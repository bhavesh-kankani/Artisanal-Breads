import express from 'express';
import { registerUser, loginUser, getMe, updateMe } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// POST /api/auth/register
router.post('/register', registerUser);

// POST /api/auth/login
router.post('/login', loginUser);

// GET & PATCH /api/auth/me
router.route('/me')
  .get(protect, getMe)
  .patch(protect, updateMe);

export default router;