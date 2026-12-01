/**
 * Shared formatting helpers and UI constants for The Artisanal Bakery Engine.
 */

export const FREE_DELIVERY_THRESHOLD = 800;
export const STANDARD_DELIVERY_FEE = 50;

export function calculateDeliveryFee(itemsPrice) {
  if (!itemsPrice || itemsPrice <= 0) return 0;
  return itemsPrice >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
}

export const DELIVERY_SLOTS = [
  {
    id: '06:00 AM - 07:15 AM',
    title: '06:00 AM – 07:15 AM',
    label: 'First Light Drop',
    desc: 'Oven-warm loaves delivered right at sunrise',
  },
  {
    id: '07:15 AM - 08:30 AM',
    title: '07:15 AM – 08:30 AM',
    label: 'Morning Breakfast Drop',
    desc: 'Fresh bread ready for your breakfast table',
  },
];

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const ORDER_STATUS_META = {
  placed: {
    label: 'Order Placed',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  in_the_oven: {
    label: 'In the Oven',
    badgeClass: 'bg-orange-100 text-orange-900 border-orange-200',
  },
  out_for_drop: {
    label: 'Out for Drop',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-200',
  },
  delivered: {
    label: 'Delivered',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  returned: {
    label: 'Returned',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-200',
  },
};

export const SUBSCRIPTION_STATUS_META = {
  active: {
    label: 'Active',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  },
  paused: {
    label: 'Paused',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
};

export const WALLET_REASON_LABELS = {
  initial_dev_grant: 'Welcome Dev Balance',
  topup: 'Wallet Top-up',
  dev_adjustment: 'Dev Balance Edit',
  order_payment: 'Order Payment',
  subscription_order_payment: '12 AM Subscription Auto-Order',
  order_refund: 'Order Cancellation Refund',
};

export function formatINR(amount) {
  return `₹${Number(amount || 0).toFixed(2)}`;
}

export function formatIndianDate(dateValue, options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!dateValue) return 'N/A';
  return new Date(dateValue).toLocaleDateString('en-IN', options);
}

export function formatIndianTime(dateValue) {
  if (!dateValue) return '';
  return new Date(dateValue).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}
