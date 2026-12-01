import express from 'express';
import {
  getWallet,
  topUpWallet,
  updateDevWalletBalance
} from '../controllers/walletController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getWallet);
router.post('/topup', topUpWallet);
router.patch('/dev-balance', updateDevWalletBalance);

export default router;
