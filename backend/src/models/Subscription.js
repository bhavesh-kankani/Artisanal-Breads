import mongoose from 'mongoose';
import addressSchema from './schemas/addressSchema.js';

/**
 * Subscription Item Sub-schema
 * Stores loaves included in each recurring morning drop
 */
const subscriptionItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Subscription item must reference a product']
    },
    name: {
      type: String,
      required: [true, 'Product name is required']
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1']
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be non-negative']
    }
  },
  { _id: false }
);

/**
 * Bread Subscription Schema
 * Recurring artisanal bread drops (e.g., Sourdough every Tuesday and Saturday)
 */
const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Subscription must belong to a user']
    },
    items: {
      type: [subscriptionItemSchema],
      validate: {
        validator: function (items) {
          return items && items.length > 0;
        },
        message: 'Subscription must contain at least one bread item'
      }
    },
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'biweekly'],
      default: 'weekly'
    },
    deliveryDays: {
      type: [String],
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      default: ['Tuesday', 'Saturday'],
      validate: {
        validator: function (days) {
          return days && days.length > 0;
        },
        message: 'Please choose at least one delivery day'
      }
    },
    deliverySlot: {
      type: String,
      enum: ['06:00 AM - 07:15 AM', '07:15 AM - 08:30 AM'],
      default: '06:00 AM - 07:15 AM'
    },
    dropInstructions: {
      type: String,
      trim: true,
      default: 'Leave on front doorstep'
    },
    deliveryAddress: {
      type: addressSchema,
      required: [true, 'Delivery address is required']
    },
    status: {
      type: String,
      enum: ['active', 'paused', 'cancelled'],
      default: 'active'
    },
    startDate: {
      type: Date,
      default: Date.now
    },
    nextDeliveryDate: {
      type: Date
    },
    itemsPrice: {
      type: Number,
      default: 0,
      min: [0, 'Items price cannot be negative']
    },
    deliveryFee: {
      type: Number,
      default: 0,
      min: [0, 'Delivery fee cannot be negative']
    },
    totalPerDrop: {
      type: Number,
      required: true,
      min: [0, 'Total per drop cannot be negative']
    },
    lastProcessedDateKey: {
      type: String,
      default: ''
    },
    lastRunStatus: {
      type: String,
      enum: ['none', 'order_placed', 'skipped_insufficient_balance', 'error'],
      default: 'none'
    },
    lastRunMessage: {
      type: String,
      default: ''
    },
    lastOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Indexes for fast lookup
subscriptionSchema.index({ user: 1, status: 1 });
subscriptionSchema.index({ status: 1, deliveryDays: 1 });

const Subscription = mongoose.model('Subscription', subscriptionSchema);
export default Subscription;
