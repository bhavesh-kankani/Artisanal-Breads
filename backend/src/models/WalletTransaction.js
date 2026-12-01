import mongoose from 'mongoose';

/**
 * Wallet Transaction Ledger Schema
 * Tracks all credits (dev grant, top-ups, order refunds) and debits (orders, subscriptions).
 */
const walletTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: ['credit', 'debit'],
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Transaction amount must be non-negative']
    },
    balanceAfter: {
      type: Number,
      required: true,
      min: [0, 'Balance cannot be negative']
    },
    reason: {
      type: String,
      enum: [
        'initial_dev_grant',
        'topup',
        'dev_adjustment',
        'order_payment',
        'subscription_order_payment',
        'order_refund'
      ],
      required: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null
    },
    subscription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      default: null
    }
  },
  {
    timestamps: true
  }
);

walletTransactionSchema.index({ user: 1, createdAt: -1 });

const WalletTransaction = mongoose.model('WalletTransaction', walletTransactionSchema);
export default WalletTransaction;
