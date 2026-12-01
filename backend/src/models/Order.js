import mongoose from 'mongoose';
import addressSchema from './schemas/addressSchema.js';

/**
 * Sub-schema: Individual Cart Item Snapshot
 * Preserves the exact price and name at the moment the bread was purchased.
 */
const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Order item must reference a product']
    },
    name: {
      type: String,
      required: [true, 'Product name snapshot is required']
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1']
    },
    price: {
      type: Number,
      required: [true, 'Price snapshot is required'],
      min: [0, 'Price must be non-negative']
    },
    imageUrl: {
      type: String,
      default: ''
    }
  },
  { _id: false } // No separate _id needed for embedded items
);

/**
 * Main Order Schema
 */
const orderSchema = new mongoose.Schema(
  {
    // 1. Who placed this order?
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Order must belong to a user']
    },

    // 2. What loaves did they buy?
    orderItems: {
      type: [orderItemSchema],
      validate: {
        validator: function (items) {
          return items && items.length > 0;
        },
        message: 'Order must contain at least one item'
      }
    },

    // 3. Where should the bread be delivered? (Reused address schema)
    deliveryAddress: {
      type: addressSchema,
      required: [true, 'Delivery address is required']
    },

    // 4. When should the morning drop happen?
    deliveryDate: {
      type: Date,
      required: [true, 'Delivery date is required for the morning drop']
    },
    deliverySlot: {
      type: String,
      required: [true, 'Delivery slot is required'],
      enum: {
        values: ['06:00 AM - 07:15 AM', '07:15 AM - 08:30 AM'],
        message: '{VALUE} is not a valid morning delivery slot'
      },
      default: '06:00 AM - 07:15 AM'
    },

    // 5. Doorstep contactless instructions
    dropInstructions: {
      type: String,
      trim: true,
      default: 'Leave on front doorstep'
    },

    // 6. Bakery Kitchen workflow state
    status: {
      type: String,
      required: true,
      enum: ['placed', 'in_the_oven', 'out_for_drop', 'delivered', 'cancelled', 'returned'],
      default: 'placed'
    },

    // 7. Payment details
    paymentMethod: {
      type: String,
      enum: ['wallet', 'card', 'upi', 'cash_on_delivery', 'mock_payment'],
      default: 'wallet'
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending'
    },
    paidAt: {
      type: Date
    },
    refundedAt: {
      type: Date
    },

    // 8. Financial totals
    itemsPrice: {
      type: Number,
      required: true,
      default: 0.0,
      min: [0, 'Items price cannot be negative']
    },
    deliveryFee: {
      type: Number,
      required: true,
      default: 0.0,
      min: [0, 'Delivery fee cannot be negative']
    },
    totalPrice: {
      type: Number,
      required: true,
      default: 0.0,
      min: [0, 'Total price cannot be negative']
    },

    // 9. Subscription flag for recurring morning loaves
    isSubscription: {
      type: Boolean,
      default: false
    },
    subscriptionFrequency: {
      type: String,
      enum: ['none', 'daily', 'weekly', 'biweekly', 'weekly_tue_sat', 'weekly_mon_thu', 'custom'],
      default: 'none'
    },
    subscription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      default: null
    },

    deliveredAt: {
      type: Date
    },
    returnedAt: {
      type: Date
    }
  },
  {
    timestamps: true // Automatically generates createdAt & updatedAt
  }
);

// Indexes: Speeds up querying tomorrow's baking batch sheet & user history
orderSchema.index({ deliveryDate: 1, status: 1 });
orderSchema.index({ user: 1, createdAt: -1 });

const Order = mongoose.model('Order', orderSchema);
export default Order;
