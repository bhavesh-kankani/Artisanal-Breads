'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import CartDrawer from '@/components/CartDrawer';
import ProtectedPageGate from '@/components/ProtectedPageGate';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useWallet } from '@/context/WalletContext';
import { ordersAPI } from '@/lib/api';
import {
  formatINR,
  formatIndianDate,
  formatIndianTime,
  ORDER_STATUS_META,
} from '@/lib/formatters';
import {
  Package,
  Truck,
  Clock,
  MapPin,
  Loader2,
  ArrowLeft,
  RotateCcw,
  XCircle,
  AlertCircle,
  Flame,
  Repeat,
  Wallet,
} from 'lucide-react';

const ORDER_TABS = [
  { id: 'all', label: 'All Orders' },
  { id: 'placed', label: 'Placed' },
  { id: 'in_the_oven', label: 'In the Oven' },
  { id: 'out_for_drop', label: 'Out for Drop' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
];

function OrderHistoryCard({ order, isBaker, onReorder, onCancel, cancellingId }) {
  const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.placed;
  const isCancelling = cancellingId === order._id;

  return (
    <article className="bg-white rounded-2xl border border-amber-900/10 p-5 sm:p-6 shadow-2xs hover:shadow-md transition-shadow space-y-4">
      {/* Top Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-100">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-serif text-base sm:text-lg font-bold text-charcoal-900">
              Order #{order._id?.slice(-8).toUpperCase()}
            </span>
            <span
              className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
            {order.isSubscription && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-crust-800 border border-amber-200">
                <Repeat className="w-3 h-3" />
                Subscription Drop
              </span>
            )}
            {order.paymentStatus === 'refunded' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Refunded to Wallet
              </span>
            )}
          </div>
          <p className="text-[11px] font-mono text-stone-500 mt-1 flex items-center gap-2">
            <span>
              Placed on {formatIndianDate(order.createdAt)} at {formatIndianTime(order.createdAt)}
            </span>
            {order.paymentMethod === 'wallet' && (
              <span className="inline-flex items-center gap-1 text-crust-700">
                &bull; <Wallet className="w-3 h-3" /> Wallet
              </span>
            )}
          </p>
        </div>

        <div className="text-left sm:text-right">
          <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 block">
            Total Amount
          </span>
          <span className="font-serif text-xl font-bold text-crust-700">
            {formatINR(order.totalPrice)}
          </span>
        </div>
      </div>

      {/* Middle Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-bold block">
            Loaves Ordered
          </span>
          <div className="space-y-1">
            {order.orderItems?.map((item, idx) => (
              <div key={idx} className="flex justify-between text-xs font-mono">
                <span className="text-charcoal-900">
                  <strong className="text-crust-700">{item.quantity}&times;</strong> {item.name}
                </span>
                <span className="text-stone-500">{formatINR(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="pt-1.5 border-t border-stone-100 flex justify-between text-[11px] font-mono text-stone-500">
            <span>Delivery Fee:</span>
            <span>{order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)}</span>
          </div>
        </div>

        <div className="bg-cream-parchment/70 rounded-xl p-3.5 border border-amber-900/10 space-y-2 text-xs">
          <div className="flex items-center gap-2 font-mono text-charcoal-900">
            <Clock className="w-3.5 h-3.5 text-crust-600 shrink-0" />
            <span>
              {formatIndianDate(order.deliveryDate, { weekday: 'short', month: 'short', day: 'numeric' })}{' '}
              &bull; <strong>{order.deliverySlot}</strong>
            </span>
          </div>
          <div className="flex items-start gap-2 text-stone-600">
            <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
            <span>
              {order.deliveryAddress?.street}
              {order.deliveryAddress?.apartment ? `, ${order.deliveryAddress.apartment}` : ''},{' '}
              {order.deliveryAddress?.city} - {order.deliveryAddress?.postalCode}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/orders/${order._id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-charcoal-900 hover:bg-charcoal-800 text-white rounded-xl text-xs font-mono font-medium transition-colors"
          >
            <Truck className="w-3.5 h-3.5 text-amber-400" />
            <span>Track Status Live</span>
          </Link>

          {!isBaker && (
            <button
              type="button"
              onClick={() => onReorder(order)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-crust-800 border border-amber-200 rounded-xl text-xs font-mono font-medium transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reorder Loaves</span>
            </button>
          )}
        </div>

        {order.cancellable ? (
          <button
            type="button"
            disabled={isCancelling}
            onClick={() => onCancel(order._id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-mono font-medium transition-colors cursor-pointer"
          >
            {isCancelling ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <XCircle className="w-3.5 h-3.5" />
            )}
            <span>Cancel &amp; Refund</span>
          </button>
        ) : (
          order.status !== 'cancelled' &&
          order.status !== 'delivered' &&
          order.status !== 'returned' &&
          order.cancelReason && (
            <span className="text-[11px] font-mono text-stone-500 max-w-md text-right">
              {order.cancelReason}
            </span>
          )
        )}
      </div>
    </article>
  );
}

export default function MyOrdersPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { addToCart, setIsDrawerOpen } = useCart();
  const { refreshWallet } = useWallet();

  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelBanner, setCancelBanner] = useState('');

  const isBaker = isAuthenticated && (user?.role === 'baker' || user?.role === 'admin');

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    let ignore = false;
    ordersAPI
      .getMyOrders()
      .then((res) => {
        if (!ignore) {
          setOrders(res.data || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || 'Failed to load order history');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [authLoading, isAuthenticated, user?._id]);

  const handleReorder = (order) => {
    order.orderItems?.forEach((item) => {
      addToCart(
        {
          _id: item.product,
          name: item.name,
          price: item.price,
          imageUrl: item.imageUrl,
          fermentationHours: 0,
        },
        item.quantity
      );
    });
    setIsDrawerOpen(true);
  };

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    setCancelBanner('');
    try {
      const res = await ordersAPI.cancelOrder(orderId);
      if (res.success && res.data) {
        setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data : o)));
        await refreshWallet();
        setCancelBanner(res.message);
      }
    } catch (err) {
      alert(err.message || 'Could not cancel order');
    } finally {
      setCancellingId(null);
    }
  };

  const filteredOrders =
    activeTab === 'all' ? orders : orders.filter((o) => o.status === activeTab);

  const totalSpent = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);

  return (
    <div className="min-h-screen bg-cream-parchment flex flex-col">
      <Header />
      {!isBaker && <CartDrawer />}

      {authLoading ? (
        <main className="flex-1 flex flex-col items-center justify-center p-6">
          <Loader2 className="w-8 h-8 text-crust-600 animate-spin mb-3" />
          <p className="font-mono text-xs text-stone-500">Loading your order history...</p>
        </main>
      ) : !isAuthenticated ? (
        <ProtectedPageGate
          badge="Order History"
          title="Sign In to View Your Orders"
          description="Sign in to track live dawn deliveries and inspect past bakery receipts."
        />
      ) : (
        <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 w-full space-y-6">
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
                My Morning Drop Orders
              </h1>
              <p className="text-xs sm:text-sm font-mono text-stone-500 mt-1">
                Manual orders &amp; 12:00 AM automated subscription drops
              </p>
            </div>

            {!isBaker && (
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-crust-600 hover:bg-crust-700 text-white rounded-xl text-xs font-mono font-bold shadow-sm transition-colors"
              >
                <Flame className="w-4 h-4 text-amber-200" />
                <span>Place New Order</span>
              </Link>
            )}
          </div>

          {cancelBanner && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono">
              {cancelBanner}
            </div>
          )}

          {/* Stats Strip */}
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
              <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-bold block">
                Total Orders
              </span>
              <span className="font-serif text-2xl font-bold text-charcoal-900 mt-1 block">
                {orders.length}
              </span>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
              <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-bold block">
                Active Drops
              </span>
              <span className="font-serif text-2xl font-bold text-crust-700 mt-1 block">
                {orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length}
              </span>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
              <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-bold block">
                Total Spent
              </span>
              <span className="font-serif text-2xl font-bold text-emerald-700 mt-1 block">
                {formatINR(totalSpent)}
              </span>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {ORDER_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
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
              <p className="text-xs font-mono text-stone-500">Fetching orders from bakery...</p>
            </div>
          ) : error ? (
            <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-16 bg-white rounded-3xl border border-amber-900/10 text-center p-8">
              <Package className="w-10 h-10 text-crust-400 mx-auto mb-3" />
              <h2 className="font-serif text-xl font-bold text-charcoal-900">No orders found</h2>
              <p className="text-xs text-stone-500 font-mono mt-1 mb-5">
                {activeTab === 'all'
                  ? "You haven't placed any morning drop orders yet."
                  : `You have no orders with status "${activeTab.replace(/_/g, ' ')}".`}
              </p>
              {!isBaker && (
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-crust-600 hover:bg-crust-700 text-white rounded-xl text-xs font-mono font-bold"
                >
                  Browse Fresh Loaves
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <OrderHistoryCard
                  key={order._id}
                  order={order}
                  isBaker={isBaker}
                  onReorder={handleReorder}
                  onCancel={handleCancelOrder}
                  cancellingId={cancellingId}
                />
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
}
