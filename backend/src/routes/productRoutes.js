import express from 'express';
import {
  getAllProducts,
  getAdminAllProducts,
  createProduct,
  updateProduct,
  getProductBySlug
} from '../controllers/productController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

// 1. Create an Express Router instance
const router = express.Router();

// Admin catalog routes (placed before :slug)
router.get('/admin/all', protect, authorize('admin'), getAdminAllProducts);
router.post('/', protect, authorize('admin'), createProduct);
router.patch('/:id', protect, authorize('admin'), updateProduct);

// Mapping public routes to their respective controller functions
router.get('/', getAllProducts);
router.get('/:slug', getProductBySlug);

export default router;