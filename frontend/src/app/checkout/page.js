'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Flame,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Clock,
  MapPin,
  User,
  Loader2,
  AlertCircle,
  Truck,
  LogIn,
  Package,
  Wallet,
  Plus,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import { ordersAPI } from '@/lib/api';
import { formatINR } from '@/lib/formatters';

const emptySubscribe = () => () => {};

function getTomorrowFormatted() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toLocaleDateString('en-IN', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

function CheckoutForm({ user, isAuthenticated, setIsAuthModalOpen, onOrderSuccess }) {
  const {
    cart,
    clearCart,
    itemsPrice,
    deliveryFee,
    totalPrice,
    deliverySlot,
    setDeliverySlot,
    dropInstructions,
    setDropInstructions,
  } = useCart();

  const { walletBalance, setIsWalletModalOpen, refreshWallet } = useWallet();

  // Initialize address from user's saved Profile defaultAddress (if set)
  const [address, setAddress] = useState({
    street: user?.defaultAddress?.street || '',
    apartment: user?.defaultAddress?.apartment || '',
    city: user?.defaultAddress?.city || '',
    postalCode: user?.defaultAddress?.postalCode || '',
    contactPhone: user?.defaultAddress?.contactPhone || user?.phone || '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');

  const formattedDeliveryDate = useSyncExternalStore(
    emptySubscribe,
    getTomorrowFormatted,
    () => 'Tomorrow Morning'
  );

  const hasSufficientBalance = walletBalance >= totalPrice;
  const shortfallAmount = Math.max(0, totalPrice - walletBalance);
  const remainingAfterOrder = Math.max(0, walletBalance - totalPrice);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setOrderError('');

    if (!isAuthenticated) {
      setOrderError('Please sign in or create an account to reserve your morning bake.');
      setIsAuthModalOpen(true);
      return;
    }

    if (user?.role === 'baker' || user?.role === 'admin') {
      setOrderError(
        'Staff accounts (baker/admin) cannot place customer orders. Please switch to a customer account.'
      );
      return;
    }

    if (!hasSufficientBalance) {
      setOrderError(
        `Insufficient wallet balance. Please add at least ${formatINR(shortfallAmount)} to place this order.`
      );
      setIsWalletModalOpen(true);
      return;
    }

    if (!address.street.trim() || !address.city.trim() || !address.postalCode.trim()) {
      setOrderError(
        'Please provide your complete delivery address (street, city, and PIN code).'
      );
      return;
    }

    setSubmitting(true);

    try {
      const targetDeliveryDate = new Date();
      targetDeliveryDate.setDate(targetDeliveryDate.getDate() + 1);

      const orderPayload = {
        orderItems: cart.map((item) => ({
          product: item.product,
          quantity: item.quantity,
        })),
        deliveryAddress: {
          street: address.street.trim(),
          apartment: address.apartment.trim(),
          city: address.city.trim(),
          postalCode: address.postalCode.trim(),
          contactPhone: address.contactPhone.trim() || user?.phone || '',
        },
        deliveryDate: targetDeliveryDate.toISOString(),
        deliverySlot,
        dropInstructions: dropInstructions || 'Leave on front doorstep',
        paymentMethod: 'wallet',
      };

      const res = await ordersAPI.create(orderPayload);

      if (res.success && res.data) {
        clearCart();
        await refreshWallet();
        onOrderSuccess(res.data);
      } else {
        throw new Error(res.message || 'Failed to place morning drop order');
      }
    } catch (err) {
      setOrderError(err.message || 'Server error while scheduling your morning drop');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 w-full">
      <div className="mb-8">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900">
          Complete Your Dawn Reservation
        </h1>
        <p className="text-stone-600 text-xs sm:text-sm font-mono mt-1">
          Baking at 3:00 AM &bull; Doorstep Delivery on {formattedDeliveryDate}
        </p>
      </div>

      {orderError && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{orderError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Customer Account Card */}
          <div className="bg-white rounded-2xl border border-amber-900/10 p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-crust-100 flex items-center justify-center text-crust-700">
                  <User className="w-4 h-4" />
                </div>
                <h2 className="font-serif text-base font-bold text-charcoal-900">
                  1. Customer Account
                </h2>
              </div>

              {isAuthenticated && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" /> Signed In
                </span>
              )}
            </div>

            {isAuthenticated ? (
              <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/60 flex items-center justify-between text-xs font-mono">
                <div>
                  <strong className="text-charcoal-900 block font-sans text-sm">
                    {user?.name}
                  </strong>
                  <span className="text-stone-500">{user?.email || user?.phone}</span>
                </div>
                <Link
                  href="/profile"
                  className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-crust-800 font-bold transition-colors"
                >
                  Edit Profile
                </Link>
              </div>
            ) : (
              <div className="p-4 bg-amber-50/70 rounded-xl border border-amber-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-stone-600 font-sans">
                  Sign in or register your customer profile so we can pay from your bakery wallet.
                </p>
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="shrink-0 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-charcoal-900 hover:bg-charcoal-800 text-white rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-amber-400" />
                  <span>Sign In / Create Account</span>
                </button>
              </div>
            )}
          </div>

          {/* 2. Delivery Address Card */}
          <div className="bg-white rounded-2xl border border-amber-900/10 p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-crust-100 flex items-center justify-center text-crust-700">
                <MapPin className="w-4 h-4" />
              </div>
              <h2 className="font-serif text-base font-bold text-charcoal-900">
                2. Doorstep Delivery Address
              </h2>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  House / Street / Locality <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })}
                  placeholder="e.g. 42, 12th Main Road, Indiranagar"
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-stone-500 mb-1">
                    Flat / Floor / Wing
                  </label>
                  <input
                    type="text"
                    value={address.apartment}
                    onChange={(e) => setAddress({ ...address, apartment: e.target.value })}
                    placeholder="e.g. Flat 402, Lotus Residency"
                    className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-stone-500 mb-1">
                    City <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    placeholder="e.g. Bengaluru"
                    className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-stone-500 mb-1">
                    PIN Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={address.postalCode}
                    onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                    placeholder="e.g. 560038"
                    className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  Delivery Rider Contact Phone
                </label>
                <input
                  type="tel"
                  value={address.contactPhone}
                  onChange={(e) => setAddress({ ...address, contactPhone: e.target.value })}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                />
              </div>
            </div>
          </div>

          {/* 3. Morning Drop Schedule & Notes */}
          <div className="bg-white rounded-2xl border border-amber-900/10 p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-crust-100 flex items-center justify-center text-crust-700">
                <Clock className="w-4 h-4" />
              </div>
              <h2 className="font-serif text-base font-bold text-charcoal-900">
                3. Morning Slot &amp; Contactless Instructions
              </h2>
            </div>

            <div className="space-y-2 mb-4">
              <label className="block text-[11px] font-mono text-stone-500 uppercase tracking-wider font-semibold">
                Selected Morning Slot
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { id: '06:00 AM - 07:15 AM', label: '06:00 – 07:15 AM', tag: 'First Light' },
                  { id: '07:15 AM - 08:30 AM', label: '07:15 – 08:30 AM', tag: 'Breakfast' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setDeliverySlot(s.id)}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between text-xs font-mono transition-all cursor-pointer ${
                      deliverySlot === s.id
                        ? 'border-crust-600 bg-amber-50/80 font-bold text-charcoal-900 shadow-2xs'
                        : 'border-stone-200 bg-stone-50/60 text-stone-600 hover:border-amber-300'
                    }`}
                  >
                    <span>{s.label}</span>
                    <span className="text-[10px] bg-crust-100 text-crust-800 px-1.5 py-0.5 rounded">
                      {s.tag}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-stone-500 uppercase tracking-wider mb-1 font-semibold">
                Doorstep Contactless Instructions
              </label>
              <input
                type="text"
                value={dropInstructions}
                onChange={(e) => setDropInstructions(e.target.value)}
                placeholder="e.g. Leave with security guard or hang in milk bag at door"
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500 font-sans"
              />
            </div>
          </div>

          {/* 4. Bakery Wallet Payment Card (Wallet-Only Enforcement) */}
          <div className="bg-white rounded-2xl border border-amber-900/10 p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-crust-100 flex items-center justify-center text-crust-700">
                  <Wallet className="w-4 h-4" />
                </div>
                <h2 className="font-serif text-base font-bold text-charcoal-900">
                  4. Pay with Artisanal Wallet
                </h2>
              </div>

              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => setIsWalletModalOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-crust-900 transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Money</span>
                </button>
              )}
            </div>

            {!isAuthenticated ? (
              <p className="text-xs font-mono text-stone-500">
                Sign in above to view your wallet balance and complete payment.
              </p>
            ) : hasSufficientBalance ? (
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2 text-xs font-mono">
                <div className="flex justify-between text-emerald-950">
                  <span>Current Wallet Balance:</span>
                  <strong className="font-bold">{formatINR(walletBalance)}</strong>
                </div>
                <div className="flex justify-between text-rose-700">
                  <span>Order Deduction:</span>
                  <strong className="font-bold">- {formatINR(totalPrice)}</strong>
                </div>
                <div className="flex justify-between pt-2 border-t border-emerald-200/80 text-emerald-900 font-bold">
                  <span>Balance After Order:</span>
                  <span>{formatINR(remainingAfterOrder)}</span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/60 space-y-3 text-xs font-mono">
                <div className="flex justify-between text-rose-900">
                  <span>Current Wallet Balance:</span>
                  <strong>{formatINR(walletBalance)}</strong>
                </div>
                <div className="flex justify-between text-rose-900">
                  <span>Order Total Required:</span>
                  <strong>{formatINR(totalPrice)}</strong>
                </div>
                <p className="text-rose-700 font-sans font-medium">
                  You need <strong>{formatINR(shortfallAmount)}</strong> more in your wallet to place this order.
                </p>
                <button
                  type="button"
                  onClick={() => setIsWalletModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-crust-600 hover:bg-crust-700 text-white rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Top Up Wallet Now</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Summary */}
        <div className="lg:col-span-5 sticky top-24 space-y-4">
          <div className="bg-white rounded-2xl border border-amber-900/10 p-5 sm:p-6 shadow-sm">
            <h2 className="font-serif text-lg font-bold text-charcoal-900 pb-3 border-b border-amber-900/10">
              Morning Drop Summary
            </h2>

            <div className="divide-y divide-stone-100 my-4 max-h-60 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.product} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={
                        item.imageUrl ||
                        'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=150&q=80'
                      }
                      alt={item.name}
                      className="w-10 h-10 rounded-lg object-cover bg-amber-50 shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="font-medium text-charcoal-900 truncate">{item.name}</h4>
                      <span className="text-stone-400 font-mono text-[11px]">
                        Qty: {item.quantity} &times; {formatINR(item.price)}
                      </span>
                    </div>
                  </div>
                  <span className="font-serif font-bold text-charcoal-900">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-amber-900/10 space-y-2 text-xs font-mono text-stone-600">
              <div className="flex justify-between">
                <span>Loaves Subtotal:</span>
                <span className="font-semibold text-charcoal-900">{formatINR(itemsPrice)}</span>
              </div>

              <div className="flex justify-between">
                <span>Dawn Delivery Fee:</span>
                <span className="font-semibold">
                  {deliveryFee === 0 ? (
                    <span className="text-emerald-700 font-bold uppercase">FREE</span>
                  ) : (
                    formatINR(deliveryFee)
                  )}
                </span>
              </div>

              <div className="flex justify-between text-base font-bold text-charcoal-900 pt-3 border-t border-stone-200">
                <span className="font-serif">Total Due (Wallet):</span>
                <span className="font-serif text-xl text-crust-700">{formatINR(totalPrice)}</span>
              </div>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={submitting || (isAuthenticated && !hasSufficientBalance)}
              className="w-full mt-6 py-3.5 px-4 bg-crust-600 hover:bg-crust-700 disabled:bg-stone-300 disabled:cursor-not-allowed text-white rounded-xl text-sm font-medium transition-all shadow-md shadow-crust-950/20 active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Deducting &amp; Booking Oven...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-amber-200" />
                  <span>Pay {formatINR(totalPrice)} via Wallet &amp; Place Order</span>
                </>
              )}
            </button>

            <p className="text-center text-[10px] font-mono text-stone-400 mt-3">
              Cancellable with instant wallet refund before 12:00 AM bake prep
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const { cart } = useCart();
  const { user, isAuthenticated, setIsAuthModalOpen } = useAuth();
  const { walletBalance, setIsWalletModalOpen } = useWallet();
  const [placedOrder, setPlacedOrder] = useState(null);

  const formattedDeliveryDate = useSyncExternalStore(
    emptySubscribe,
    getTomorrowFormatted,
    () => 'Tomorrow Morning'
  );

  // Only show the previous receipt when the cart is empty so adding new loaves always starts a fresh checkout!
  if (placedOrder && cart.length === 0) {
    return (
      <div className="min-h-screen bg-cream-parchment flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-xl w-full bg-white rounded-3xl border border-amber-900/10 p-6 sm:p-10 shadow-xl shadow-amber-950/5 text-center">
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-6 shadow-inner animate-pulse">
            <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12" />
          </div>

          <span className="text-xs font-mono uppercase tracking-widest text-crust-700 font-bold block mb-1">
            Dawn Bake Confirmed
          </span>

          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900">
            Your Morning Loaves Are In The Queue! 🥖
          </h1>

          <p className="text-stone-600 text-xs sm:text-sm mt-3 leading-relaxed">
            Our bakers will mix, shape, and slide your loaves into the stone-deck ovens at 3:00 AM. Expect warm delivery at your doorstep.
          </p>

          <div className="my-6 p-5 bg-amber-50/60 rounded-2xl border border-amber-900/10 text-left space-y-3 font-mono text-xs">
            <div className="flex justify-between border-b border-amber-900/10 pb-2">
              <span className="text-stone-500">Order Reference:</span>
              <span className="font-bold text-charcoal-900">
                #{placedOrder._id?.slice(-8).toUpperCase()}
              </span>
            </div>

            <div className="flex justify-between border-b border-amber-900/10 pb-2">
              <span className="text-stone-500">Delivery Window:</span>
              <span className="font-bold text-crust-700">
                {formattedDeliveryDate} &bull; {placedOrder.deliverySlot}
              </span>
            </div>

            <div className="flex justify-between border-b border-amber-900/10 pb-2">
              <span className="text-stone-500">Drop Location:</span>
              <span className="font-medium text-stone-800 text-right">
                {placedOrder.deliveryAddress?.street}, {placedOrder.deliveryAddress?.city} -{' '}
                {placedOrder.deliveryAddress?.postalCode}
              </span>
            </div>

            <div className="flex justify-between border-b border-amber-900/10 pb-2">
              <span className="text-stone-500">Drop Note:</span>
              <span className="font-medium text-stone-800 italic">
                {placedOrder.dropInstructions}
              </span>
            </div>

            <div className="flex justify-between pt-1 text-sm font-bold text-charcoal-900">
              <span className="font-serif">Paid via Wallet:</span>
              <span className="font-serif text-crust-700 text-base">
                {formatINR(placedOrder.totalPrice)}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <Link
              href={`/orders/${placedOrder._id}`}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-charcoal-900 hover:bg-charcoal-800 text-white rounded-xl text-xs sm:text-sm font-medium transition-all shadow-md active:scale-98"
            >
              <Truck className="w-4 h-4 text-amber-400" />
              <span>Track Morning Drop Status Live</span>
            </Link>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Link
                href="/orders"
                className="flex items-center justify-center gap-1.5 py-2.5 px-4 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-mono font-medium transition-colors"
              >
                <Package className="w-3.5 h-3.5" />
                <span>View My Orders</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setPlacedOrder(null);
                  router.push('/');
                }}
                className="flex items-center justify-center gap-1.5 py-2.5 px-4 bg-amber-100 hover:bg-amber-200 text-crust-900 rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Place Another Order</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Empty Basket Fallback
  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-cream-parchment flex items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white rounded-3xl border border-amber-900/10 p-8 shadow-sm">
          <Flame className="w-12 h-12 text-crust-500 mx-auto mb-4 animate-pulse" />
          <h2 className="font-serif text-2xl font-bold text-charcoal-900">Your Basket is Empty</h2>
          <p className="text-stone-600 text-xs sm:text-sm mt-2 mb-6">
            Add cold-fermented sourdough or brioche before entering checkout.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-crust-600 hover:bg-crust-700 text-white rounded-xl text-xs font-medium transition-all shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Browse Tomorrow&apos;s Bake</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-parchment flex flex-col">
      <header className="sticky top-0 z-30 bg-charcoal-900 text-white border-b border-stone-800 py-4 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-lg bg-crust-600 flex items-center justify-center text-white shadow-sm">
              <Flame className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <span className="font-serif text-lg font-bold text-white block leading-tight">
                The Artisanal Bakery
              </span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400">
                Morning Drop Checkout
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            {isAuthenticated && user?.role !== 'baker' && (
              <button
                type="button"
                onClick={() => setIsWalletModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-800 hover:bg-stone-700 border border-amber-500/30 text-xs font-mono text-amber-200 cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5 text-amber-400" />
                <span>{formatINR(walletBalance)}</span>
              </button>
            )}
            <Link
              href="/"
              className="text-xs font-mono text-stone-300 hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Store</span>
            </Link>
          </div>
        </div>
      </header>

      <CheckoutForm
        key={user?._id || 'guest'}
        user={user}
        isAuthenticated={isAuthenticated}
        setIsAuthModalOpen={setIsAuthModalOpen}
        onOrderSuccess={(newOrder) => setPlacedOrder(newOrder)}
      />
    </div>
  );
}
