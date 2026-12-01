import express from 'express';
import {
  createSubscription,
  getMySubscriptions,
  updateSubscriptionStatus,
  triggerMidnightBatch
} from '../controllers/subscriptionController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All subscription endpoints are protected (user must be logged in)
router.use(protect);

router.post('/process-midnight', triggerMidnightBatch);
router.post('/', createSubscription);
router.get('/my', getMySubscriptions);
router.patch('/:id/status', updateSubscriptionStatus);

export default router;
