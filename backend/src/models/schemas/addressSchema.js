import mongoose from 'mongoose';

/**
 * Shared Delivery Address Sub-schema
 * Reusable across Orders, Subscriptions, and Customer Profiles
 */
export const addressSchema = new mongoose.Schema(
  {
    street: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true
    },
    apartment: {
      type: String,
      trim: true,
      default: ''
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    postalCode: {
      type: String,
      required: [true, 'Postal code is required'],
      trim: true
    },
    contactPhone: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { _id: false }
);

export default addressSchema;
