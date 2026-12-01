import Subscription from '../models/Subscription.js';
import Order from '../models/Order.js';
import { verifyAndPriceItems } from '../utils/pricing.js';
import {
  debitWallet,
  creditWallet,
  InsufficientWalletBalanceError
} from './walletService.js';
import { getISTDateKey, getISTWeekday, getISTClock } from '../utils/orderRules.js';

const DAY_INDEX = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6
};

/**
 * Computes the next delivery Date after a reference date based on frequency & deliveryDays.
 */
export const calculateNextSubscriptionDate = (frequency, deliveryDays, afterDate = new Date()) => {
  const base = new Date(afterDate);

  if (frequency === 'daily') {
    const next = new Date(base);
    next.setDate(base.getDate() + 1);
    next.setHours(6, 0, 0, 0);
    return next;
  }

  const targetIndices = (deliveryDays || [])
    .map((d) => DAY_INDEX[d])
    .filter((i) => i !== undefined)
    .sort((a, b) => a - b);

  if (targetIndices.length === 0) {
    const fallback = new Date(base);
    fallback.setDate(base.getDate() + 7);
    fallback.setHours(6, 0, 0, 0);
    return fallback;
  }

  const minOffset = frequency === 'biweekly' ? 8 : 1;
  const maxOffset = frequency === 'biweekly' ? 21 : 7;

  for (let offset = minOffset; offset <= maxOffset; offset++) {
    const candidate = new Date(base);
    candidate.setDate(base.getDate() + offset);
    if (targetIndices.includes(candidate.getDay())) {
      candidate.setHours(6, 0, 0, 0);
      return candidate;
    }
  }

  const fallback = new Date(base);
  fallback.setDate(base.getDate() + 7);
  fallback.setHours(6, 0, 0, 0);
  return fallback;
};

/**
 * Checks whether an active subscription is due on the given IST date.
 */
const isSubscriptionDueOnDate = (sub, todayKey, todayWeekday) => {
  if (sub.lastProcessedDateKey === todayKey) return false;
  if (sub.frequency === 'daily') return true;
  if (!sub.deliveryDays?.includes(todayWeekday)) return false;

  if (sub.frequency === 'biweekly' && sub.nextDeliveryDate) {
    const nextKey = getISTDateKey(sub.nextDeliveryDate);
    return nextKey <= todayKey;
  }

  return true;
};

/**
 * Processes due subscriptions (at 12:00 AM IST, or manually in dev testing).
 * - Checks wallet balance before placing each order.
 * - Deducts atomically and creates an Order (isSubscription: true) that appears in My Orders & Baker Sheet.
 * - If wallet lacks funds, keeps subscription active, skips today, and logs skip notice.
 */
export const processDueSubscriptions = async ({
  now = new Date(),
  onlyUserId = null,
  onlySubscriptionId = null,
  force = false
} = {}) => {
  const todayKey = getISTDateKey(now);
  const todayWeekday = getISTWeekday(now);

  const query = { status: 'active' };
  if (onlyUserId) query.user = onlyUserId;
  if (onlySubscriptionId) query._id = onlySubscriptionId;

  const activeSubs = await Subscription.find(query);

  const summary = {
    processedDateKey: todayKey,
    weekday: todayWeekday,
    evaluated: 0,
    placed: [],
    skippedInsufficientBalance: [],
    errors: []
  };

  for (const sub of activeSubs) {
    const due = force ? true : isSubscriptionDueOnDate(sub, todayKey, todayWeekday);
    if (!due) continue;

    summary.evaluated += 1;

    try {
      // 1. Re-verify catalog prices & calculate delivery fee (FREE >= ₹800, else ₹50)
      const { verifiedItems, itemsPrice, deliveryFee, totalPrice } = await verifyAndPriceItems(
        sub.items
      );

      // 2. Attempt atomic wallet debit
      const { transaction } = await debitWallet({
        userId: sub.user,
        amount: totalPrice,
        reason: 'subscription_order_payment',
        description: `12:00 AM Auto-Order (${sub.frequency} subscription)`,
        subscriptionId: sub._id
      });

      // 3. Create morning drop Order (targeting today's 6:00 AM IST drop for the 3:00 AM bake)
      const deliveryDate = new Date(`${todayKey}T06:00:00.000+05:30`);
      let order;
      try {
        order = await Order.create({
          user: sub.user,
          orderItems: verifiedItems,
          deliveryAddress: sub.deliveryAddress,
          deliveryDate,
          deliverySlot: sub.deliverySlot,
          dropInstructions: sub.dropInstructions,
          status: 'placed',
          paymentMethod: 'wallet',
          paymentStatus: 'paid',
          paidAt: now,
          itemsPrice,
          deliveryFee,
          totalPrice,
          isSubscription: true,
          subscriptionFrequency: sub.frequency,
          subscription: sub._id
        });
      } catch (orderErr) {
        // Compensate wallet debit if order creation fails
        await creditWallet({
          userId: sub.user,
          amount: totalPrice,
          reason: 'order_refund',
          description: 'Automatic rollback refund for failed subscription order creation',
          subscriptionId: sub._id
        });
        throw orderErr;
      }

      if (transaction) {
        transaction.order = order._id;
        await transaction.save();
      }

      // 4. Update subscription run status & advance nextDeliveryDate
      sub.itemsPrice = itemsPrice;
      sub.deliveryFee = deliveryFee;
      sub.totalPerDrop = totalPrice;
      sub.lastProcessedDateKey = todayKey;
      sub.lastRunStatus = 'order_placed';
      sub.lastRunMessage = `Order #${order._id.toString().slice(-8).toUpperCase()} placed for ₹${totalPrice.toFixed(2)}`;
      sub.lastOrder = order._id;
      sub.nextDeliveryDate = calculateNextSubscriptionDate(sub.frequency, sub.deliveryDays, now);
      await sub.save();

      summary.placed.push({
        subscriptionId: sub._id,
        orderId: order._id,
        totalPrice
      });
    } catch (err) {
      if (err instanceof InsufficientWalletBalanceError) {
        // Skip today's order, keep subscription active for the next scheduled day
        sub.lastProcessedDateKey = todayKey;
        sub.lastRunStatus = 'skipped_insufficient_balance';
        sub.lastRunMessage = `Skipped on ${todayKey}: Insufficient wallet balance (Needed ₹${err.requiredAmount.toFixed(2)}, had ₹${err.availableBalance.toFixed(2)})`;
        sub.nextDeliveryDate = calculateNextSubscriptionDate(sub.frequency, sub.deliveryDays, now);
        await sub.save();

        summary.skippedInsufficientBalance.push({
          subscriptionId: sub._id,
          requiredAmount: err.requiredAmount,
          availableBalance: err.availableBalance
        });
      } else {
        sub.lastRunStatus = 'error';
        sub.lastRunMessage = `Failed on ${todayKey}: ${err.message}`;
        await sub.save();

        summary.errors.push({
          subscriptionId: sub._id,
          message: err.message
        });
      }
    }
  }

  return summary;
};

let schedulerInterval = null;
let lastTriggeredMidnightKey = '';

/**
 * Starts the automatic 12:00 AM IST background scheduler.
 * Polls every 60s and executes once when IST clock enters 00:00 (12:00 AM).
 */
export const startMidnightSubscriptionScheduler = () => {
  if (schedulerInterval) return;

  const checkAndRun = async () => {
    const now = new Date();
    const { hour, minute } = getISTClock(now);
    const todayKey = getISTDateKey(now);

    // Run during the 12:00 AM - 12:04 AM IST window once per dateKey
    if (hour === 0 && minute < 5 && lastTriggeredMidnightKey !== todayKey) {
      lastTriggeredMidnightKey = todayKey;
      console.log(`🕛 [Scheduler] Running 12:00 AM IST subscription orders for ${todayKey}...`);
      try {
        const result = await processDueSubscriptions({ now });
        console.log(
          `✅ [Scheduler] 12:00 AM batch finished: ${result.placed.length} placed, ${result.skippedInsufficientBalance.length} skipped (insufficient wallet).`
        );
      } catch (err) {
        console.error('❌ [Scheduler] Midnight subscription job failed:', err.message);
      }
    }
  };

  schedulerInterval = setInterval(checkAndRun, 60 * 1000);
  console.log('⏰ [Scheduler] 12:00 AM IST automated subscription engine armed.');
};
