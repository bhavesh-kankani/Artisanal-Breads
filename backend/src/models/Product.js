import mongoose from 'mongoose';

/**
 * Product Schema
 * Blueprint for artisanal breads and morning sourdough items
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide the bread name'],
      trim: true
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Please specify a category'],
      enum: ['sourdough', 'brioche', 'baguette', 'bagel', 'pastry']
    },
    description: {
      type: String,
      required: [true, 'Please provide a product description']
    },
    fermentationHours: {
      type: Number,
      default: 0 // e.g., 36 hours for long cold-fermented sourdough
    },
    ingredients: {
      type: [String],
      default: []
    },
    allergens: {
      type: [String],
      default: ['Gluten']
    },
    price: {
      type: Number,
      required: [true, 'Please provide the price'],
      min: [0, 'Price must be positive']
    },
    imageUrl: {
      type: String,
      default: ''
    },
    dailyBatchLimit: {
      type: Number,
      required: true,
      default: 30 // Maximum loaves baked per morning drop
    },
    isAvailable: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

const Product = mongoose.model('Product', productSchema);
export default Product;