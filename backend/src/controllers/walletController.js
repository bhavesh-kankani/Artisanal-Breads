import WalletTransaction from '../models/WalletTransaction.js';
import {
  ensureUserWalletInitialized,
  creditWallet,
  setDevWalletBalance
} from '../services/walletService.js';

const isDevMode = () => process.env.NODE_ENV !== 'production';

/**
 * @desc    Get current user's wallet balance and recent transactions
 * @route   GET /api/wallet
 * @access  Private (Customer / Admin)
 */
export const getWallet = async (req, res) => {
  try {
    if (['baker', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Wallet is not available for staff (baker/admin) accounts.'
      });
    }

    const user = await ensureUserWalletInitialized(req.user._id);
    const transactions = await WalletTransaction.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30);

    res.status(200).json({
      success: true,
      data: {
        walletBalance: user.walletBalance,
        isDevEditable: isDevMode(),
        transactions
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve wallet details',
      error: error.message
    });
  }
};

/**
 * @desc    Add money into the customer's wallet
 * @route   POST /api/wallet/topup
 * @access  Private (Customer / Admin)
 */
export const topUpWallet = async (req, res) => {
  try {
    if (['baker', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Staff accounts (baker/admin) cannot top up a wallet.'
      });
    }

    const { amount } = req.body;
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid top-up amount greater than ₹0.'
      });
    }

    if (numericAmount > 100000) {
      return res.status(400).json({
        success: false,
        message: 'Single top-up cannot exceed ₹1,00,000.'
      });
    }

    const { walletBalance, transaction } = await creditWallet({
      userId: req.user._id,
      amount: numericAmount,
      reason: 'topup',
      description: `Added ₹${numericAmount.toFixed(2)} to bakery wallet`
    });

    res.status(200).json({
      success: true,
      message: `₹${numericAmount.toFixed(2)} added to your wallet!`,
      data: {
        walletBalance,
        transaction
      }
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to add money to wallet'
    });
  }
};

/**
 * @desc    Set wallet balance directly during development testing
 * @route   PATCH /api/wallet/dev-balance
 * @access  Private (Dev mode only)
 */
export const updateDevWalletBalance = async (req, res) => {
  try {
    if (!isDevMode()) {
      return res.status(403).json({
        success: false,
        message: 'Direct wallet balance editing is disabled in production.'
      });
    }

    if (['baker', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Staff accounts (baker/admin) cannot edit wallet balance.'
      });
    }

    const { balance } = req.body;
    const { walletBalance, transaction } = await setDevWalletBalance({
      userId: req.user._id,
      targetBalance: balance
    });

    res.status(200).json({
      success: true,
      message: `Dev wallet balance updated to ₹${walletBalance.toFixed(2)}`,
      data: {
        walletBalance,
        transaction
      }
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to update dev wallet balance'
    });
  }
};
