import express from 'express';
import {
  createOrder,
  getBatchSheet,
  updateOrderStatus,
  getMyOrders,
  getOrderById,
  cancelMyOrder
} from '../controllers/orderController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// 1. All order routes require login
router.use(protect);

// 2. Specific static paths MUST come before dynamic parameter (:id) paths!
// Baker & Kitchen Staff endpoints (Protected + RBAC)
router.get('/baker/batch-sheet', authorize('baker', 'admin'), getBatchSheet);
router.patch('/:id/status', authorize('baker', 'admin'), updateOrderStatus);

// 3. Customer endpoints
router.post('/', createOrder);
router.get('/my', getMyOrders);
router.patch('/:id/cancel', cancelMyOrder);
router.get('/:id', getOrderById);

export default router;
