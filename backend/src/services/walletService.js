import User from '../models/User.js';
import WalletTransaction from '../models/WalletTransaction.js';

export const DEFAULT_DEV_WALLET_BALANCE = Number(process.env.DEFAULT_WALLET_BALANCE ?? 10000);

export class InsufficientWalletBalanceError extends Error {
  constructor(requiredAmount, availableBalance) {
    super(
      `Insufficient wallet balance. Required ₹${Number(requiredAmount).toFixed(2)}, available ₹${Number(availableBalance).toFixed(2)}.`
    );
    this.name = 'InsufficientWalletBalanceError';
    this.statusCode = 400;
    this.requiredAmount = requiredAmount;
    this.availableBalance = availableBalance;
  }
}

/**
 * Ensures an existing user document has a numeric walletBalance persisted in MongoDB.
 * Uses a direct MongoDB query ($exists: false / null) because Mongoose hydrates
 * schema defaults in memory even when the field is missing in the database.
 */
export const ensureUserWalletInitialized = async (userId) => {
  const initializedLegacy = await User.findOneAndUpdate(
    {
      _id: userId,
      $or: [{ walletBalance: { $exists: false } }, { walletBalance: null }]
    },
    { $set: { walletBalance: DEFAULT_DEV_WALLET_BALANCE } },
    { returnDocument: 'after' }
  );

  if (initializedLegacy) {
    await WalletTransaction.create({
      user: initializedLegacy._id,
      type: 'credit',
      amount: DEFAULT_DEV_WALLET_BALANCE,
      balanceAfter: initializedLegacy.walletBalance,
      reason: 'initial_dev_grant',
      description: 'Initial development wallet balance'
    });
    return initializedLegacy;
  }

  return await User.findById(userId);
};

/**
 * Atomically credits a user's wallet and writes a transaction ledger entry.
 */
export const creditWallet = async ({
  userId,
  amount,
  reason = 'topup',
  description = 'Wallet top-up',
  orderId = null,
  subscriptionId = null
}) => {
  const numericAmount = Number(Number(amount).toFixed(2));
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    const error = new Error('Credit amount must be greater than zero.');
    error.statusCode = 400;
    throw error;
  }

  await ensureUserWalletInitialized(userId);

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $inc: { walletBalance: numericAmount } },
    { returnDocument: 'after' }
  );

  if (!updatedUser) {
    const error = new Error('User account not found.');
    error.statusCode = 404;
    throw error;
  }

  // Round floating point drift
  updatedUser.walletBalance = Number(updatedUser.walletBalance.toFixed(2));
  await updatedUser.save();

  const transaction = await WalletTransaction.create({
    user: updatedUser._id,
    type: 'credit',
    amount: numericAmount,
    balanceAfter: updatedUser.walletBalance,
    reason,
    description,
    order: orderId,
    subscription: subscriptionId
  });

  return { walletBalance: updatedUser.walletBalance, transaction };
};

/**
 * Atomically debits a user's wallet only if walletBalance >= amount.
 * Prevents concurrent overdraws.
 */
export const debitWallet = async ({
  userId,
  amount,
  reason = 'order_payment',
  description = 'Order payment',
  orderId = null,
  subscriptionId = null
}) => {
  const numericAmount = Number(Number(amount).toFixed(2));
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    const error = new Error('Debit amount must be greater than zero.');
    error.statusCode = 400;
    throw error;
  }

  const existingUser = await ensureUserWalletInitialized(userId);
  if (!existingUser) {
    const error = new Error('User account not found.');
    error.statusCode = 404;
    throw error;
  }

  const updatedUser = await User.findOneAndUpdate(
    { _id: userId, walletBalance: { $gte: numericAmount } },
    { $inc: { walletBalance: -numericAmount } },
    { returnDocument: 'after' }
  );

  if (!updatedUser) {
    throw new InsufficientWalletBalanceError(numericAmount, existingUser.walletBalance);
  }

  updatedUser.walletBalance = Number(updatedUser.walletBalance.toFixed(2));
  await updatedUser.save();

  const transaction = await WalletTransaction.create({
    user: updatedUser._id,
    type: 'debit',
    amount: numericAmount,
    balanceAfter: updatedUser.walletBalance,
    reason,
    description,
    order: orderId,
    subscription: subscriptionId
  });

  return { walletBalance: updatedUser.walletBalance, transaction };
};

/**
 * Development helper to set an arbitrary wallet balance (e.g. testing ₹0 or ₹500).
 */
export const setDevWalletBalance = async ({ userId, targetBalance }) => {
  const numericTarget = Number(Number(targetBalance).toFixed(2));
  if (!Number.isFinite(numericTarget) || numericTarget < 0) {
    const error = new Error('Wallet balance must be a valid non-negative number.');
    error.statusCode = 400;
    throw error;
  }

  const existing = await ensureUserWalletInitialized(userId);
  if (!existing) {
    const error = new Error('User account not found.');
    error.statusCode = 404;
    throw error;
  }

  const delta = Number((numericTarget - existing.walletBalance).toFixed(2));
  existing.walletBalance = numericTarget;
  await existing.save();

  let transaction = null;
  if (delta !== 0) {
    transaction = await WalletTransaction.create({
      user: existing._id,
      type: delta > 0 ? 'credit' : 'debit',
      amount: Math.abs(delta),
      balanceAfter: numericTarget,
      reason: 'dev_adjustment',
      description: `Dev balance adjusted to ₹${numericTarget.toFixed(2)}`
    });
  }

  return { walletBalance: numericTarget, transaction };
};
