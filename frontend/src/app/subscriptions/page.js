'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import CartDrawer from '@/components/CartDrawer';
import ProtectedPageGate from '@/components/ProtectedPageGate';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import { productsAPI, subscriptionsAPI } from '@/lib/api';
import {
  formatINR,
  formatIndianDate,
  DELIVERY_SLOTS,
  DAYS_OF_WEEK,
  SUBSCRIPTION_STATUS_META,
  FREE_DELIVERY_THRESHOLD,
  calculateDeliveryFee,
} from '@/lib/formatters';
import {
  RefreshCw,
  Calendar,
  Clock,
  MapPin,
  Loader2,
  ArrowLeft,
  PauseCircle,
  PlayCircle,
  XCircle,
  Plus,
  Minus,
  AlertCircle,
  CheckCircle2,
  Wallet,
  Sparkles,
} from 'lucide-react';

function SubscriptionCard({
  subscription,
  onStatusChange,
  onSimulateMidnight,
  onOpenWallet,
  updatingId,
  simulatingId,
}) {
  const meta = SUBSCRIPTION_STATUS_META[subscription.status] || SUBSCRIPTION_STATUS_META.active;
  const isUpdating = updatingId === subscription._id;
  const isSimulating = simulatingId === subscription._id;

  return (
    <article className="bg-white rounded-2xl border border-amber-900/10 p-5 sm:p-6 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-100">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="font-serif text-base sm:text-lg font-bold text-charcoal-900 capitalize">
              {subscription.frequency} Bread Ritual
            </span>
            <span
              className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
          </div>
          <p className="text-[11px] font-mono text-stone-500 mt-1 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-crust-600" />
            <span>
              Next Drop:{' '}
              <strong className="text-charcoal-900">
                {formatIndianDate(subscription.nextDeliveryDate)}
              </strong>{' '}
              (Order auto-places at 12:00 AM)
            </span>
          </p>
        </div>

        <div className="text-left sm:text-right">
          <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 block">
            Total Per Drop
          </span>
          <span className="font-serif text-xl font-bold text-crust-700">
            {formatINR(subscription.totalPerDrop)}
          </span>
          <span className="text-[10px] font-mono text-stone-400 block">
            {subscription.deliveryFee > 0
              ? `Includes ${formatINR(subscription.deliveryFee)} delivery`
              : 'FREE delivery'}
          </span>
        </div>
      </div>

      {/* Last 12 AM Run Feedback Banner */}
      {subscription.lastRunStatus === 'skipped_insufficient_balance' && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{subscription.lastRunMessage}</span>
          </div>
          <button
            type="button"
            onClick={onOpenWallet}
            className="px-3 py-1 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-[11px] font-bold cursor-pointer"
          >
            Top Up Wallet
          </button>
        </div>
      )}

      {subscription.lastRunStatus === 'order_placed' && subscription.lastOrder && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{subscription.lastRunMessage}</span>
          </div>
          <Link
            href={`/orders/${subscription.lastOrder}`}
            className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-bold"
          >
            Track Order &rarr;
          </Link>
        </div>
      )}

      {/* Days & Multi-Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-bold block">
            Scheduled Delivery Days
          </span>
          <div className="flex flex-wrap gap-1.5">
            {subscription.deliveryDays?.map((day) => (
              <span
                key={day}
                className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-amber-100 text-crust-800 font-semibold"
              >
                {day}
              </span>
            ))}
          </div>

          <div className="pt-2 space-y-1">
            {subscription.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between text-xs font-mono">
                <span className="text-charcoal-900">
                  <strong className="text-crust-700">{item.quantity}&times;</strong> {item.name}
                </span>
                <span className="text-stone-500">{formatINR(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-cream-parchment/70 rounded-xl p-3.5 border border-amber-900/10 space-y-2 text-xs">
          <div className="flex items-center gap-2 font-mono text-charcoal-900">
            <Clock className="w-3.5 h-3.5 text-crust-600 shrink-0" />
            <span>{subscription.deliverySlot}</span>
          </div>
          <div className="flex items-start gap-2 text-stone-600">
            <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
            <span>
              {subscription.deliveryAddress?.street}
              {subscription.deliveryAddress?.apartment
                ? `, ${subscription.deliveryAddress.apartment}`
                : ''}
              , {subscription.deliveryAddress?.city} - {subscription.deliveryAddress?.postalCode}
            </span>
          </div>
          {subscription.dropInstructions && (
            <p className="text-[11px] italic text-stone-500">
              &ldquo;{subscription.dropInstructions}&rdquo;
            </p>
          )}
        </div>
      </div>

      {/* Controls */}
      {subscription.status !== 'cancelled' && (
        <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
          {/* Dev Simulator Trigger for Instant Testing */}
          {subscription.status === 'active' ? (
            <button
              type="button"
              disabled={isSimulating}
              onClick={() => onSimulateMidnight(subscription._id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-charcoal-900 hover:bg-charcoal-800 text-amber-300 rounded-xl text-xs font-mono font-medium transition-colors cursor-pointer"
              title="Simulate the 12:00 AM automated wallet order right now"
            >
              {isSimulating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>Trigger 12 AM Batch Now (Dev)</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-2">
            {subscription.status === 'active' ? (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onStatusChange(subscription._id, 'paused')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-xl text-xs font-mono font-medium transition-colors cursor-pointer"
              >
                {isUpdating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <PauseCircle className="w-3.5 h-3.5" />
                )}
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onStatusChange(subscription._id, 'active')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-mono font-medium transition-colors cursor-pointer"
              >
                {isUpdating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <PlayCircle className="w-3.5 h-3.5" />
                )}
                <span>Resume</span>
              </button>
            )}

            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onStatusChange(subscription._id, 'cancelled')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-mono font-medium transition-colors cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

function CreateSubscriptionForm({ products, user, onCreated, onCancel }) {
  // Map of productId -> quantity (allows selecting ANY number of products in ANY quantity)
  const [quantities, setQuantities] = useState({});
  const [frequency, setFrequency] = useState('weekly');
  const [deliveryDays, setDeliveryDays] = useState(['Tuesday', 'Saturday']);
  const [deliverySlot, setDeliverySlot] = useState(DELIVERY_SLOTS[0].id);
  const [dropInstructions, setDropInstructions] = useState('Hang in cloth bag on main door handle');
  const [address, setAddress] = useState({
    street: user?.defaultAddress?.street || '',
    apartment: user?.defaultAddress?.apartment || '',
    city: user?.defaultAddress?.city || '',
    postalCode: user?.defaultAddress?.postalCode || '',
    contactPhone: user?.defaultAddress?.contactPhone || user?.phone || '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const adjustQuantity = (productId, delta) => {
    setQuantities((prev) => {
      const nextQty = Math.max(0, (prev[productId] || 0) + delta);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: nextQty };
    });
  };

  const toggleDay = (day) => {
    setDeliveryDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  // Compute live subtotal & delivery fee
  const selectedItemsList = products
    .filter((p) => (quantities[p._id] || 0) > 0)
    .map((p) => ({ product: p._id, quantity: quantities[p._id], details: p }));

  const itemsPrice = Number(
    selectedItemsList
      .reduce((sum, item) => sum + item.details.price * item.quantity, 0)
      .toFixed(2)
  );
  const deliveryFee = calculateDeliveryFee(itemsPrice);
  const totalPerDrop = Number((itemsPrice + deliveryFee).toFixed(2));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (selectedItemsList.length === 0) {
      setFormError('Please select at least one loaf for your subscription.');
      return;
    }

    if (frequency !== 'daily' && deliveryDays.length === 0) {
      setFormError('Please choose at least one delivery day.');
      return;
    }

    if (!address.street.trim() || !address.city.trim() || !address.postalCode.trim()) {
      setFormError('Please complete your delivery address (street, city, PIN code).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await subscriptionsAPI.create({
        items: selectedItemsList.map((i) => ({ product: i.product, quantity: i.quantity })),
        frequency,
        deliveryDays: frequency === 'daily' ? DAYS_OF_WEEK : deliveryDays,
        deliverySlot,
        dropInstructions,
        deliveryAddress: address,
      });

      if (res.success && res.data) {
        onCreated(res.data);
      }
    } catch (err) {
      setFormError(err.message || 'Failed to start subscription');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-3xl border border-amber-900/15 p-6 shadow-md space-y-6"
    >
      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
        <div>
          <h2 className="font-serif text-lg font-bold text-charcoal-900">
            Build Your Morning Bread Subscription
          </h2>
          <p className="text-[11px] font-mono text-stone-500">
            Select any loaves &amp; quantities &bull; Orders auto-place at 12:00 AM via your Wallet
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-mono text-stone-500 hover:text-charcoal-900 cursor-pointer"
        >
          Close
        </button>
      </div>

      {formError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
          {formError}
        </div>
      )}

      {/* Multi-Product Selector Grid */}
      <div>
        <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500 font-bold mb-2.5">
          1. Select Breads &amp; Quantities
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {products.map((product) => {
            const qty = quantities[product._id] || 0;
            const isSelected = qty > 0;
            return (
              <div
                key={product._id}
                className={`p-3 rounded-2xl border flex items-center gap-3 transition-all ${
                  isSelected
                    ? 'border-crust-600 bg-amber-50/70 shadow-2xs'
                    : 'border-stone-200 bg-stone-50/50'
                }`}
              >
                <img
                  src={
                    product.imageUrl ||
                    'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=200&q=80'
                  }
                  alt={product.name}
                  className="w-14 h-14 rounded-xl object-cover shrink-0 bg-amber-100"
                />

                <div className="flex-1 min-w-0">
                  <h4 className="font-serif text-xs sm:text-sm font-bold text-charcoal-900 truncate">
                    {product.name}
                  </h4>
                  <span className="text-[11px] font-mono text-crust-700 font-semibold block">
                    {formatINR(product.price)} / loaf
                  </span>
                  {product.fermentationHours > 0 && (
                    <span className="text-[10px] font-mono text-stone-400">
                      {product.fermentationHours}h Ferment
                    </span>
                  )}
                </div>

                {/* Quantity Stepper */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => adjustQuantity(product._id, -1)}
                    disabled={qty === 0}
                    className="w-7 h-7 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 disabled:opacity-40 text-stone-700 flex items-center justify-center cursor-pointer"
                    aria-label={`Decrease ${product.name}`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-xs font-mono font-bold text-charcoal-900">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustQuantity(product._id, 1)}
                    className="w-7 h-7 rounded-lg bg-crust-600 hover:bg-crust-700 text-white flex items-center justify-center cursor-pointer"
                    aria-label={`Increase ${product.name}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Frequency & Slot */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] font-mono text-stone-500 mb-1">Cadence</label>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value)}
            className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
          >
            <option value="daily">Daily (Every Morning)</option>
            <option value="weekly">Weekly (Selected Days)</option>
            <option value="biweekly">Bi-Weekly (Every 2 Weeks)</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-mono text-stone-500 mb-1">Morning Slot</label>
          <select
            value={deliverySlot}
            onChange={(e) => setDeliverySlot(e.target.value)}
            className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
          >
            {DELIVERY_SLOTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.label})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Delivery Days (shown for Weekly / Bi-Weekly) */}
      {frequency !== 'daily' && (
        <div>
          <label className="block text-[11px] font-mono text-stone-500 mb-2">Delivery Days</label>
          <div className="flex flex-wrap gap-2">
            {DAYS_OF_WEEK.map((day) => {
              const active = deliveryDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`px-3 py-1 rounded-full text-xs font-mono transition-colors cursor-pointer ${
                    active
                      ? 'bg-crust-600 text-white font-bold'
                      : 'bg-stone-100 text-stone-600 hover:bg-amber-50'
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Delivery Address */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          type="text"
          required
          value={address.street}
          onChange={(e) => setAddress({ ...address, street: e.target.value })}
          placeholder="Street / Locality (e.g. Indiranagar)"
          className="sm:col-span-2 text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
        />
        <input
          type="text"
          value={address.apartment}
          onChange={(e) => setAddress({ ...address, apartment: e.target.value })}
          placeholder="Flat / Floor (e.g. Flat 402)"
          className="text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
        />
        <input
          type="text"
          required
          value={address.city}
          onChange={(e) => setAddress({ ...address, city: e.target.value })}
          placeholder="City (e.g. Bengaluru)"
          className="text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
        />
        <input
          type="text"
          required
          value={address.postalCode}
          onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
          placeholder="PIN Code (e.g. 560038)"
          className="text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
        />
        <input
          type="text"
          value={dropInstructions}
          onChange={(e) => setDropInstructions(e.target.value)}
          placeholder="Drop notes"
          className="text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
        />
      </div>

      {/* Pricing Summary & Wallet Notice */}
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-900/10 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 text-xs font-mono text-stone-700">
          <div className="flex items-center gap-2">
            <Wallet className="w-3.5 h-3.5 text-crust-600" />
            <span>
              Loaves: <strong>{formatINR(itemsPrice)}</strong> &bull; Delivery:{' '}
              <strong>
                {itemsPrice === 0
                  ? '₹0.00'
                  : deliveryFee === 0
                  ? 'FREE'
                  : `${formatINR(deliveryFee)} (Free ≥ ${formatINR(FREE_DELIVERY_THRESHOLD)})`}
              </strong>
            </span>
          </div>
          <p className="text-[11px] text-stone-500">
            Deducted automatically from your wallet at 12:00 AM (3 hrs before 3:00 AM baking).
          </p>
        </div>

        <div className="text-right">
          <span className="text-[10px] font-mono uppercase text-stone-400 block">
            Per Morning Drop
          </span>
          <span className="font-serif text-xl font-bold text-crust-700">
            {formatINR(totalPerDrop)}
          </span>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-mono text-stone-600 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || selectedItemsList.length === 0}
          className="px-5 py-2.5 bg-crust-600 hover:bg-crust-700 disabled:bg-stone-300 text-white rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
        >
          {submitting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5" />
          )}
          <span>Activate Subscription ({formatINR(totalPerDrop)}/drop)</span>
        </button>
      </div>
    </form>
  );
}

export default function MySubscriptionsPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { refreshWallet, setIsWalletModalOpen } = useWallet();

  const [subscriptions, setSubscriptions] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeFilter, setActiveFilter] = useState('active');
  const [showCreator, setShowCreator] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [simulatingId, setSimulatingId] = useState(null);
  const [batchMessage, setBatchMessage] = useState('');

  const isBaker = isAuthenticated && (user?.role === 'baker' || user?.role === 'admin');

  const reloadSubscriptions = async () => {
    const res = await subscriptionsAPI.getMySubscriptions();
    setSubscriptions(res.data || []);
  };

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    let ignore = false;
    Promise.all([subscriptionsAPI.getMySubscriptions(), productsAPI.getAll()])
      .then(([subRes, prodRes]) => {
        if (!ignore) {
          setSubscriptions(subRes.data || []);
          setProducts(prodRes.data || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || 'Unable to load subscriptions');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [authLoading, isAuthenticated, user?._id]);

  const handleStatusChange = async (id, nextStatus) => {
    setUpdatingId(id);
    try {
      const res = await subscriptionsAPI.updateStatus(id, nextStatus);
      if (res.success && res.data) {
        setSubscriptions((prev) => prev.map((sub) => (sub._id === id ? res.data : sub)));
      }
    } catch (err) {
      alert(err.message || 'Failed to update subscription status');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSimulateMidnight = async (subscriptionId) => {
    setSimulatingId(subscriptionId);
    setBatchMessage('');
    try {
      const res = await subscriptionsAPI.processMidnightBatch({
        subscriptionId,
        force: true,
      });
      await reloadSubscriptions();
      await refreshWallet();
      setBatchMessage(res.message);
    } catch (err) {
      alert(err.message || 'Midnight simulation failed');
    } finally {
      setSimulatingId(null);
    }
  };

  const filteredSubscriptions =
    activeFilter === 'all'
      ? subscriptions
      : subscriptions.filter((s) => s.status === activeFilter);

  return (
    <div className="min-h-screen bg-cream-parchment flex flex-col">
      <Header />
      {!isBaker && <CartDrawer />}

      {authLoading ? (
        <main className="flex-1 flex flex-col items-center justify-center p-6">
          <Loader2 className="w-8 h-8 text-crust-600 animate-spin mb-3" />
          <p className="font-mono text-xs text-stone-500">Loading your bread subscriptions...</p>
        </main>
      ) : !isAuthenticated ? (
        <ProtectedPageGate
          badge="Subscriptions"
          title="Sign In to View Subscriptions"
          description="Sign in to view your active recurring bread deliveries, pause drops, or customize your schedule."
        />
      ) : (
        <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 w-full space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-stone-500 hover:text-crust-700 mb-2 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Storefront</span>
              </Link>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900">
                My Bread Subscriptions
              </h1>
              <p className="text-xs sm:text-sm font-mono text-stone-500 mt-1">
                Auto-orders place at 12:00 AM via your Wallet &bull; Freshly baked at 3:00 AM
              </p>
            </div>

            {!isBaker && !showCreator && products.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCreator(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-crust-600 hover:bg-crust-700 text-white rounded-xl text-xs font-mono font-bold shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Subscription</span>
              </button>
            )}
          </div>

          {batchMessage && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-crust-900 text-xs font-mono flex items-center justify-between gap-3">
              <span>{batchMessage}</span>
              <Link
                href="/orders"
                className="font-bold underline text-crust-700 shrink-0"
              >
                View My Orders &rarr;
              </Link>
            </div>
          )}

          {showCreator && (
            <CreateSubscriptionForm
              key={user?._id}
              products={products}
              user={user}
              onCreated={(newSub) => {
                setSubscriptions((prev) => [newSub, ...prev]);
                setActiveFilter('active');
                setShowCreator(false);
              }}
              onCancel={() => setShowCreator(false)}
            />
          )}

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {[
              { id: 'active', label: `Active (${subscriptions.filter((s) => s.status === 'active').length})` },
              { id: 'paused', label: `Paused (${subscriptions.filter((s) => s.status === 'paused').length})` },
              { id: 'cancelled', label: 'Cancelled' },
              { id: 'all', label: 'All' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeFilter === tab.id
                    ? 'bg-charcoal-900 text-white shadow-sm'
                    : 'bg-white text-stone-600 hover:bg-amber-50 border border-amber-900/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-7 h-7 text-crust-600 animate-spin mb-3" />
              <p className="text-xs font-mono text-stone-500">Checking recurring schedules...</p>
            </div>
          ) : error ? (
            <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : filteredSubscriptions.length === 0 ? (
            <div className="py-16 bg-white rounded-3xl border border-amber-900/10 text-center p-8">
              <RefreshCw className="w-10 h-10 text-crust-400 mx-auto mb-3" />
              <h2 className="font-serif text-xl font-bold text-charcoal-900">
                No {activeFilter === 'all' ? '' : activeFilter} subscriptions
              </h2>
              <p className="text-xs text-stone-500 font-mono mt-1 mb-5">
                Start a recurring multi-loaf sourdough ritual for automatic 6:30 AM drops.
              </p>
              {!isBaker && !showCreator && products.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCreator(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-crust-600 hover:bg-crust-700 text-white rounded-xl text-xs font-mono font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Start a Subscription</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSubscriptions.map((sub) => (
                <SubscriptionCard
                  key={sub._id}
                  subscription={sub}
                  onStatusChange={handleStatusChange}
                  onSimulateMidnight={handleSimulateMidnight}
                  onOpenWallet={() => setIsWalletModalOpen(true)}
                  updatingId={updatingId}
                  simulatingId={simulatingId}
                />
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
}
