import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import productRoutes from './routes/productRoutes.js';
import authRoutes from './routes/authRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';
import walletRoutes from './routes/walletRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { startMidnightSubscriptionScheduler } from './services/subscriptionScheduler.js';

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: '🥖 Artisanal Bakery API is running!',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/products', productRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/admin', adminRoutes);

const startServer = async () => {
  await connectDB(); // DB connection first and then listen
  startMidnightSubscriptionScheduler(); // Arm 12:00 AM IST subscription auto-order engine

  app.listen(PORT, () => {
    console.log(`🚀 [Server] Artisanal Bakery API running on http://localhost:${PORT}`);
  });
};

startServer();
