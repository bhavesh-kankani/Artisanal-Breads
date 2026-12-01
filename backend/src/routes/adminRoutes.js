import express from 'express';
import {
  listBakers,
  createBaker,
  getOrdersByDate,
  getCustomerDashboardNoPII
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// All admin routes strictly require authenticated Admin role
router.use(protect, authorize('admin'));

router.route('/bakers').get(listBakers).post(createBaker);
router.get('/orders', getOrdersByDate);
router.get('/customer-dashboard', getCustomerDashboardNoPII);

export default router;
