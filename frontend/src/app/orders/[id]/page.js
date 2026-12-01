'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Flame, 
  ArrowLeft, 
  Clock, 
  MapPin, 
  Truck, 
  CheckCircle2, 
  RefreshCw, 
  Loader2, 
  AlertCircle,
  Home,
  FileCheck
} from 'lucide-react';
import { ordersAPI } from '@/lib/api';

const PIPELINE_STAGES = [
  {
    key: 'placed',
    stepNumber: 1,
    title: 'Order Confirmed',
    subtitle: 'Flour weighed & starter fed for 3:00 AM bake',
    icon: FileCheck,
  },
  {
    key: 'in_the_oven',
    stepNumber: 2,
    title: 'In the Oven',
    subtitle: 'Scored & baking on stone deck at 260°C',
    icon: Flame,
  },
  {
    key: 'out_for_drop',
    stepNumber: 3,
    title: 'Out for Morning Drop',
    subtitle: 'Packed in kraft bag & cyclist on route',
    icon: Truck,
  },
  {
    key: 'delivered',
    stepNumber: 4,
    title: 'Delivered at Doorstep',
    subtitle: 'Warm contactless drop on your porch',
    icon: Home,
  },
];

const STATUS_ORDER = ['placed', 'in_the_oven', 'out_for_drop', 'delivered'];

function TrackerContent() {
  const params = useParams();
  const orderId = params?.id;
  const router = useRouter();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const refreshOrder = async (isPolling = false) => {
    if (!orderId) return;
    if (!isPolling) setLoading(true);
    else setRefreshing(true);
    setError('');

    try {
      const res = await ordersAPI.getOrderById(orderId);
      if (res.success && res.data) {
        setOrder(res.data);
      } else {
        throw new Error(res.message || 'Order not found');
      }
    } catch (err) {
      if (!isPolling) {
        setError(err.message || 'Unable to retrieve order tracking info');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial load
  useEffect(() => {
    let ignore = false;
    if (!orderId) return;

    ordersAPI.getOrderById(orderId)
      .then((res) => {
        if (!ignore && res.success && res.data) {
          setOrder(res.data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || 'Unable to retrieve order tracking info');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [orderId]);

  // Real-time polling every 8 seconds if order is active
  useEffect(() => {
    if (
      !order ||
      order.status === 'delivered' ||
      order.status === 'cancelled' ||
      order.status === 'returned'
    ) {
      return;
    }

    const interval = setInterval(() => {
      refreshOrder(true);
    }, 8000);

    return () => clearInterval(interval);
  }, [order, orderId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-parchment flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-9 h-9 text-crust-600 animate-spin mb-4" />
        <h2 className="font-serif text-xl font-bold text-charcoal-900">
          Tracking Morning Loaf Dispatch...
        </h2>
        <p className="text-stone-500 font-mono text-xs mt-1">Connecting to live bakery dispatch engine</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-cream-parchment flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200 p-8 shadow-sm">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h2 className="font-serif text-xl font-bold text-charcoal-900">Could Not Find Order</h2>
          <p className="text-stone-600 text-xs sm:text-sm mt-2 mb-6">{error || 'Order does not exist'}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => refreshOrder()}
              className="px-4 py-2 bg-crust-600 text-white rounded-xl text-xs font-mono font-medium hover:bg-crust-700 transition-colors"
            >
              Retry
            </button>
            <Link
              href="/"
              className="px-4 py-2 bg-stone-100 text-stone-700 rounded-xl text-xs font-mono font-medium hover:bg-stone-200 transition-colors"
            >
              Back to Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Calculate current pipeline progression
  const currentStatusIndex = STATUS_ORDER.indexOf(order.status);
  const isCancelled = order.status === 'cancelled';
  const isReturned = order.status === 'returned';
  const isTerminalClosed = isCancelled || isReturned;

  return (
    <div className="min-h-screen bg-cream-parchment flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-charcoal-900 text-white border-b border-stone-800 py-4 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-lg bg-crust-600 flex items-center justify-center text-white shadow-sm">
              <Flame className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <span className="font-serif text-lg font-bold text-white block leading-tight">
                The Artisanal Bakery
              </span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400">
                Live Dawn Order Dispatch
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refreshOrder(true)}
              disabled={refreshing}
              className="text-xs font-mono text-stone-300 hover:text-white flex items-center gap-1.5 transition-colors py-1.5 px-3 rounded-lg hover:bg-white/10"
              title="Poll live status"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-amber-400' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <Link
              href="/"
              className="text-xs font-mono text-stone-300 hover:text-white flex items-center gap-1.5 transition-colors py-1.5 px-3 rounded-lg hover:bg-white/10"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Store</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Tracker Container */}
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 w-full space-y-8">
        
        {/* Top Reference & Summary Banner */}
        <div className="bg-white rounded-3xl border border-amber-900/10 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[11px] font-mono uppercase tracking-widest text-crust-700 font-bold">
                  Order Tracking
                </span>
                {order.isSubscription && (
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-crust-800">
                    Subscription Auto-Drop
                  </span>
                )}
                {order.paymentMethod === 'wallet' && (
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
                    {order.paymentStatus === 'refunded' ? 'Refunded to Wallet' : 'Paid via Wallet'}
                  </span>
                )}
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900">
                #{order._id?.slice(-8).toUpperCase()}
              </h1>
              <p className="text-xs text-stone-500 font-mono mt-1">
                Placed on {new Date(order.createdAt).toLocaleDateString('en-IN')} at{' '}
                {new Date(order.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>

            <div className="text-right">
              <span className="text-[11px] font-mono text-stone-400 uppercase tracking-wider block">
                Target Morning Drop
              </span>
              <span className="font-serif text-base sm:text-lg font-bold text-charcoal-900 block">
                {order.deliverySlot}
              </span>
              <span className="inline-block mt-1 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-crust-800">
                {new Date(order.deliveryDate).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
            </div>
          </div>

          {/* Cancellation / Return Notice */}
          {isCancelled && (
            <div className="mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono text-center">
              This order was cancelled by the bakery. If you have questions, please reach out to the kitchen staff.
            </div>
          )}

          {isReturned && (
            <div className="mt-6 p-4 rounded-2xl bg-purple-50 border border-purple-200 text-purple-800 text-xs font-mono text-center">
              This order has been marked as returned{order.paymentStatus === 'refunded' ? ' and refunded to your wallet' : ''}.
            </div>
          )}

          {/* ------------------------------------------------------------- */}
          {/* THE 4-STEP VISUAL BREAD STATUS PIPELINE                      */}
          {/* ------------------------------------------------------------- */}
          {!isTerminalClosed && (
            <div className="mt-8 pt-2">
              <h2 className="text-xs font-mono uppercase tracking-widest text-stone-400 mb-6 font-semibold">
                Live Kitchen &amp; Drop Progress
              </h2>

              <div className="relative">
                {/* Horizontal Progress Line behind circles */}
                <div className="hidden sm:block absolute top-6 left-12 right-12 h-1 bg-stone-200 z-0">
                  <div
                    className="h-full bg-crust-600 transition-all duration-700 ease-out"
                    style={{
                      width: `${(Math.max(0, currentStatusIndex) / (STATUS_ORDER.length - 1)) * 100}%`,
                    }}
                  />
                </div>

                {/* Steps Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 relative z-10">
                  {PIPELINE_STAGES.map((stage, idx) => {
                    const isCompleted = currentStatusIndex > idx;
                    const isCurrent = currentStatusIndex === idx;
                    const isPending = currentStatusIndex < idx;
                    const IconComponent = stage.icon;

                    return (
                      <div
                        key={stage.key}
                        className={`flex sm:flex-col items-center sm:text-center gap-4 sm:gap-2 transition-all ${
                          isCurrent
                            ? 'opacity-100 scale-102'
                            : isCompleted
                            ? 'opacity-90'
                            : 'opacity-40'
                        }`}
                      >
                        {/* Circle Badge */}
                        <div
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-md shrink-0 ${
                            isCurrent
                              ? 'bg-crust-600 text-white ring-4 ring-crust-100 animate-pulse'
                              : isCompleted
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border-2 border-stone-300 text-stone-400'
                          }`}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-6 h-6 text-white" />
                          ) : (
                            <IconComponent className="w-5 h-5" />
                          )}
                        </div>

                        {/* Text info */}
                        <div className="sm:mt-2">
                          <span className="text-[10px] font-mono uppercase tracking-wider block text-stone-400 font-bold">
                            Step {stage.stepNumber}
                          </span>
                          <h4
                            className={`font-serif text-sm font-bold leading-tight ${
                              isCurrent ? 'text-crust-700' : 'text-charcoal-900'
                            }`}
                          >
                            {stage.title}
                          </h4>
                          <p className="text-[11px] text-stone-500 font-sans mt-0.5 leading-tight">
                            {stage.subtitle}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Delivery Details & Itemized Receipt */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          
          {/* Left: Porch Drop Information */}
          <div className="bg-white rounded-3xl border border-amber-900/10 p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-stone-100">
              <MapPin className="w-4 h-4 text-crust-600" />
              <h3 className="font-serif text-base font-bold text-charcoal-900">
                Porch Drop Details
              </h3>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div>
                <span className="text-stone-400 block text-[11px]">Destination:</span>
                <p className="font-sans text-sm font-medium text-charcoal-900">
                  {order.deliveryAddress?.street}
                  {order.deliveryAddress?.apartment ? `, ${order.deliveryAddress?.apartment}` : ''}
                </p>
                <p className="text-stone-600 font-sans text-xs">
                  {order.deliveryAddress?.city}, {order.deliveryAddress?.postalCode}
                </p>
              </div>

              <div>
                <span className="text-stone-400 block text-[11px]">Contact Phone:</span>
                <p className="text-stone-800">{order.deliveryAddress?.contactPhone || 'N/A'}</p>
              </div>

              <div>
                <span className="text-stone-400 block text-[11px]">Doorstep Instructions:</span>
                <p className="font-sans italic bg-amber-50/80 p-2.5 rounded-xl border border-amber-900/10 text-stone-700">
                  &ldquo;{order.dropInstructions}&rdquo;
                </p>
              </div>
            </div>
          </div>

          {/* Right: Ordered Breads Breakdown */}
          <div className="bg-white rounded-3xl border border-amber-900/10 p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-stone-100">
              <Flame className="w-4 h-4 text-crust-600" />
              <h3 className="font-serif text-base font-bold text-charcoal-900">
                Morning Loaves
              </h3>
            </div>

            <div className="divide-y divide-stone-100">
              {order.orderItems?.map((item, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center font-serif text-crust-700 font-bold">
                      {item.quantity}&times;
                    </div>
                    <div>
                      <h5 className="font-medium text-charcoal-900">{item.name}</h5>
                      <span className="text-stone-400 font-mono text-[11px]">
                        ₹{Number(item.price).toFixed(2)} each
                      </span>
                    </div>
                  </div>
                  <span className="font-serif font-bold text-charcoal-900">
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Financial summary */}
            <div className="pt-3 border-t border-amber-900/10 space-y-1.5 text-xs font-mono text-stone-600">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>₹{Number(order.itemsPrice).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Dawn Delivery:</span>
                <span>
                  {order.deliveryFee === 0 ? (
                    <strong className="text-emerald-700 uppercase">FREE</strong>
                  ) : (
                    `₹${Number(order.deliveryFee).toFixed(2)}`
                  )}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-charcoal-900 pt-2 border-t border-stone-100">
                <span className="font-serif">Total:</span>
                <span className="font-serif text-crust-700 text-base">
                  ₹{Number(order.totalPrice).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

export default function OrderTrackerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-cream-parchment flex flex-col items-center justify-center p-6 text-center">
          <Loader2 className="w-9 h-9 text-crust-600 animate-spin mb-4" />
          <h2 className="font-serif text-xl font-bold text-charcoal-900">
            Connecting to Live Dispatch...
          </h2>
        </div>
      }
    >
      <TrackerContent />
    </Suspense>
  );
}
