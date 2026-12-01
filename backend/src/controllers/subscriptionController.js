import Subscription from '../models/Subscription.js';
import { verifyAndPriceItems } from '../utils/pricing.js';
import {
  calculateNextSubscriptionDate,
  processDueSubscriptions
} from '../services/subscriptionScheduler.js';

const ALL_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
];

/**
 * @desc    Create a recurring bread subscription (multi-item, Daily/Weekly/Bi-Weekly)
 * @route   POST /api/subscriptions
 * @access  Private
 */
export const createSubscription = async (req, res) => {
  try {
    if (['baker', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Staff accounts (baker/admin) cannot create customer subscriptions.'
      });
    }

    const {
      items,
      frequency = 'weekly',
      deliveryDays,
      deliverySlot,
      dropInstructions,
      deliveryAddress
    } = req.body;

    if (!['daily', 'weekly', 'biweekly'].includes(frequency)) {
      return res.status(400).json({
        success: false,
        message: 'Frequency must be daily, weekly, or biweekly'
      });
    }

    const normalizedDays = frequency === 'daily' ? ALL_WEEKDAYS : deliveryDays;

    if (!normalizedDays || normalizedDays.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one delivery day'
      });
    }

    if (
      !deliveryAddress ||
      !deliveryAddress.street ||
      !deliveryAddress.city ||
      !deliveryAddress.postalCode
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a complete delivery address'
      });
    }

    // Shared server-side product & pricing verification (FREE >= ₹800, else ₹50)
    const {
      verifiedItems,
      itemsPrice,
      deliveryFee,
      totalPrice
    } = await verifyAndPriceItems(items);

    const nextDeliveryDate = calculateNextSubscriptionDate(frequency, normalizedDays);

    const subscription = await Subscription.create({
      user: req.user._id,
      items: verifiedItems,
      frequency,
      deliveryDays: normalizedDays,
      deliverySlot: deliverySlot || '06:00 AM - 07:15 AM',
      dropInstructions: dropInstructions || 'Leave on front doorstep',
      deliveryAddress,
      itemsPrice,
      deliveryFee,
      totalPerDrop: totalPrice,
      nextDeliveryDate,
      status: 'active'
    });

    res.status(201).json({
      success: true,
      message: 'Bread subscription activated! Orders will auto-place at 12:00 AM using your wallet. 🥖',
      data: subscription
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to create subscription'
    });
  }
};

/**
 * @desc    Get logged-in user subscriptions
 * @route   GET /api/subscriptions/my
 * @access  Private
 */
export const getMySubscriptions = async (req, res) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }

    const subscriptions = await Subscription.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: subscriptions.length, data: subscriptions });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch subscriptions',
      error: error.message
    });
  }
};

/**
 * @desc    Update subscription status (active, paused, cancelled)
 * @route   PATCH /api/subscriptions/:id/status
 * @access  Private
 */
export const updateSubscriptionStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'paused', 'cancelled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const subscription = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!subscription) {
      return res.status(404).json({ success: false, message: 'Subscription not found' });
    }

    subscription.status = status;
    if (status === 'active') {
      subscription.nextDeliveryDate = calculateNextSubscriptionDate(
        subscription.frequency,
        subscription.deliveryDays
      );
    }
    await subscription.save();

    res.status(200).json({
      success: true,
      message: `Subscription successfully updated to ${status}`,
      data: subscription
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update subscription',
      error: error.message
    });
  }
};

/**
 * @desc    Dev / Staff endpoint to simulate the 12:00 AM automated subscription order batch
 * @route   POST /api/subscriptions/process-midnight
 * @access  Private (Dev mode for testing own subscriptions, or Baker/Admin globally)
 */
export const triggerMidnightBatch = async (req, res) => {
  try {
    const isStaff = req.user.role === 'baker' || req.user.role === 'admin';
    const isDev = process.env.NODE_ENV !== 'production';

    if (!isStaff && !isDev) {
      return res.status(403).json({
        success: false,
        message: 'Only kitchen staff can trigger the midnight subscription batch in production.'
      });
    }

    const { subscriptionId, force = false } = req.body || {};

    const summary = await processDueSubscriptions({
      now: new Date(),
      onlyUserId: isStaff ? null : req.user._id,
      onlySubscriptionId: subscriptionId || null,
      force: Boolean(force && isDev)
    });

    res.status(200).json({
      success: true,
      message: `12:00 AM batch check complete: ${summary.placed.length} order(s) placed, ${summary.skippedInsufficientBalance.length} skipped due to insufficient wallet balance.`,
      data: summary
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to process midnight subscription batch',
      error: error.message
    });
  }
};
