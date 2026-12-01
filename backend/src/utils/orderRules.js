/**
 * Shared IST (Asia/Kolkata) date & order cancellation rule helpers.
 * Morning bake begins at 3:00 AM IST; 12:00 AM IST (3 hours prior) is the cutoff.
 */

const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns YYYY-MM-DD for a given Date in Asia/Kolkata timezone.
 */
export const getISTDateKey = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date(date));

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
};

/**
 * Returns weekday name (e.g. 'Monday') in Asia/Kolkata timezone.
 */
export const getISTWeekday = (date = new Date()) => {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: IST_TIMEZONE,
    weekday: 'long'
  }).format(new Date(date));
};

/**
 * Returns { hour, minute } in 24-hour Asia/Kolkata time.
 */
export const getISTClock = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(new Date(date));

  return {
    hour: Number(parts.find((p) => p.type === 'hour')?.value ?? 0),
    minute: Number(parts.find((p) => p.type === 'minute')?.value ?? 0)
  };
};

/**
 * Returns a Date representing 00:00:00.000 IST for a given YYYY-MM-DD key.
 */
export const getISTMidnightDate = (dateKey) => {
  return new Date(`${dateKey}T00:00:00.000+05:30`);
};

/**
 * Evaluates whether an order can currently be cancelled & refunded:
 * 1. If preparation already began (status !== 'placed'), no cancellation or refund.
 * 2. Scheduled orders created before 12:00 AM of deliveryDate are cancellable only before 12:00 AM.
 * 3. Instant manual orders placed after 12:00 AM remain cancellable only while status === 'placed'.
 * 4. Subscription auto-orders placed at 12:00 AM are past the 12:00 AM cutoff.
 */
export const evaluateOrderCancellation = (order, now = new Date()) => {
  if (!order) {
    return { allowed: false, reason: 'Order not found.' };
  }

  if (order.status === 'cancelled') {
    return { allowed: false, reason: 'Order is already cancelled.' };
  }

  if (order.status === 'returned') {
    return { allowed: false, reason: 'Order has already been returned.' };
  }

  if (order.status !== 'placed') {
    return {
      allowed: false,
      reason:
        'Bread preparation has already started. This order cannot be cancelled or refunded online—please contact the bakery for further conversation.'
    };
  }

  if (order.isSubscription) {
    return {
      allowed: false,
      reason:
        'Subscription orders placed at 12:00 AM cannot be cancelled online as preparation begins shortly. Please contact the bakery for further conversation.'
    };
  }

  const deliveryKey = getISTDateKey(order.deliveryDate);
  const deliveryMidnight = getISTMidnightDate(deliveryKey);
  const createdAt = new Date(order.createdAt);

  // Scheduled prior to 12:00 AM cutoff on delivery day
  if (createdAt < deliveryMidnight && now >= deliveryMidnight) {
    return {
      allowed: false,
      reason:
        'Cancellation window closed at 12:00 AM (3 hours before baking). Please contact the bakery for further conversation.'
    };
  }

  return { allowed: true, reason: '' };
};
