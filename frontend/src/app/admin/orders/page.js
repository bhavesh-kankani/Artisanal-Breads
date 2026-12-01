'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import AdminShell from '@/components/AdminShell';
import { adminAPI, ordersAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  formatINR,
  formatIndianDate,
  formatIndianTime,
  ORDER_STATUS_META,
} from '@/lib/formatters';
import {
  Calendar,
  RefreshCw,
  Loader2,
  PackageCheck,
  XCircle,
  RotateCcw,
  Truck,
  MapPin,
} from 'lucide-react';

function getDateOffsetStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

const STATUS_TABS = [
  { id: 'all', label: 'All Statuses' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'returned', label: 'Returned' },
  { id: 'placed', label: 'Placed' },
  { id: 'in_the_oven', label: 'In the Oven' },
  { id: 'out_for_drop', label: 'Out for Drop' },
];

const UPDATABLE_STATUSES = [
  { value: 'placed', label: 'Order Placed' },
  { value: 'in_the_oven', label: 'In the Oven' },
  { value: 'out_for_drop', label: 'Out for Drop' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'returned', label: 'Returned' },
];

function AdminOrdersByDateContent() {
  const { user, isAuthenticated } = useAuth();
  const isAdmin = isAuthenticated && user?.role === 'admin';

  const [selectedDate, setSelectedDate] = useState(() => getDateOffsetStr(0));
  const [statusFilter, setStatusFilter] = useState('all');
  const [ordersData, setOrdersData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const loadOrders = useCallback(
    async (isRefresh = false) => {
      if (!isAdmin) return;
      if (!isRefresh) setLoading(true);
      else setRefreshing(true);
      setError('');

      try {
        const res = await adminAPI.getOrdersByDate(selectedDate, statusFilter);
        if (res.success) {
          setOrdersData(res);
        } else {
          throw new Error(res.message || 'Failed to load orders');
        }
      } catch (err) {
        setError(err.message || 'Unable to fetch orders for this date');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAdmin, selectedDate, statusFilter]
  );

  useEffect(() => {
    if (!isAdmin) return;
    let ignore = false;

    adminAPI
      .getOrdersByDate(selectedDate, statusFilter)
      .then((res) => {
        if (!ignore && res.success) {
          setOrdersData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || 'Unable to fetch orders for this date');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [isAdmin, selectedDate, statusFilter]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await ordersAPI.updateStatus(orderId, nextStatus);
      if (res.success) {
        await loadOrders(true);
      }
    } catch (err) {
      alert(err.message || 'Failed to update order status');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const summary = ordersData?.summary || {
    totalOrders: 0,
    delivered: 0,
    cancelled: 0,
    returned: 0,
    netRevenue: 0,
  };
  const orders = ordersData?.data || [];

  return (
    <AdminShell
      title="Orders by Date"
      subtitle="Inspect daily morning drop orders and manage delivered, cancelled, and returned statuses"
      actions={
        <button
          type="button"
          onClick={() => loadOrders(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-200 hover:bg-amber-50 text-xs font-mono font-semibold text-stone-700 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-crust-600' : ''}`} />
          <span>Refresh Date</span>
        </button>
      }
    >
      {/* Date Picker Bar */}
      <section className="bg-white rounded-2xl border border-amber-900/10 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-crust-600" />
            <span className="font-mono text-xs uppercase tracking-wider text-stone-500 font-bold">
              Delivery Date:
            </span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="font-mono text-xs px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-crust-500 font-semibold"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {[
              { label: 'Yesterday', offset: -1 },
              { label: 'Today', offset: 0 },
              { label: 'Tomorrow', offset: 1 },
            ].map((preset) => {
              const dateStr = getDateOffsetStr(preset.offset);
              const active = selectedDate === dateStr;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSelectedDate(dateStr)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono cursor-pointer transition-colors ${
                    active
                      ? 'bg-charcoal-900 text-white font-bold'
                      : 'bg-stone-100 text-stone-600 hover:bg-amber-50'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <span className="text-xs font-mono text-stone-500">
          Net Revenue ({selectedDate}): <strong className="text-emerald-700">{formatINR(summary.netRevenue)}</strong>
        </span>
      </section>

      {/* Date Status Summary Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
              Total Orders
            </span>
            <Truck className="w-4 h-4 text-crust-600" />
          </div>
          <span className="font-serif text-3xl font-bold text-charcoal-900 mt-1 block">
            {summary.totalOrders}
          </span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-emerald-200 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
              Delivered
            </span>
            <PackageCheck className="w-4 h-4" />
          </div>
          <span className="font-serif text-3xl font-bold text-emerald-700 mt-1 block">
            {summary.delivered}
          </span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-rose-200 shadow-2xs">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
              Cancelled
            </span>
            <XCircle className="w-4 h-4" />
          </div>
          <span className="font-serif text-3xl font-bold text-rose-700 mt-1 block">
            {summary.cancelled}
          </span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-purple-200 shadow-2xs">
          <div className="flex items-center justify-between text-purple-700">
            <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
              Returned
            </span>
            <RotateCcw className="w-4 h-4" />
          </div>
          <span className="font-serif text-3xl font-bold text-purple-800 mt-1 block">
            {summary.returned}
          </span>
        </div>
      </section>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-medium whitespace-nowrap transition-colors cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-charcoal-900 text-white shadow-sm'
                : 'bg-white text-stone-600 hover:bg-amber-50 border border-amber-900/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
          {error}
        </div>
      )}

      {/* Orders List */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center">
          <Loader2 className="w-7 h-7 text-crust-600 animate-spin mb-3" />
          <p className="text-xs font-mono text-stone-500">Loading orders for {selectedDate}...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="py-16 bg-white rounded-3xl border border-amber-900/10 text-center p-8">
          <Calendar className="w-10 h-10 text-crust-400 mx-auto mb-3" />
          <h2 className="font-serif text-xl font-bold text-charcoal-900">
            No orders found for {selectedDate}
          </h2>
          <p className="text-xs font-mono text-stone-500 mt-1">
            {statusFilter === 'all'
              ? 'Try picking another date above.'
              : `No orders with status "${statusFilter.replace(/_/g, ' ')}" on this date.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.placed;
            const isUpdating = updatingOrderId === order._id;

            return (
              <article
                key={order._id}
                className="bg-white rounded-2xl border border-amber-900/10 p-5 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-base font-bold text-charcoal-900">
                        Order #{order._id?.slice(-8).toUpperCase()}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                        {order.customerRef}
                      </span>
                      {order.paymentStatus === 'refunded' && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Refunded
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-stone-500 mt-1">
                      Slot: <strong>{order.deliverySlot}</strong> &bull; Placed{' '}
                      {formatIndianDate(order.createdAt)} at {formatIndianTime(order.createdAt)}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-[10px] font-mono uppercase text-stone-400 block">
                      Total
                    </span>
                    <span className="font-serif text-xl font-bold text-crust-700">
                      {formatINR(order.totalPrice)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1 font-mono">
                    {order.orderItems?.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span className="text-charcoal-900">
                          <strong className="text-crust-700">{item.quantity}&times;</strong> {item.name}
                        </span>
                        <span className="text-stone-500">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 bg-cream-parchment/70 p-3 rounded-xl border border-amber-900/10">
                    <div className="flex items-center gap-1.5 font-mono text-stone-600">
                      <MapPin className="w-3.5 h-3.5 text-crust-600 shrink-0" />
                      <span>
                        {order.deliveryArea?.city || 'City N/A'}
                        {order.deliveryArea?.postalCode
                          ? ` - ${order.deliveryArea.postalCode}`
                          : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-stone-500">Status:</span>
                      <select
                        value={order.status}
                        disabled={isUpdating}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        aria-label={`Change status for order ${order._id}`}
                        className="text-xs font-mono font-bold px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-crust-500 cursor-pointer"
                      >
                        {UPDATABLE_STATUSES.map((st) => (
                          <option key={st.value} value={st.value}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                      {isUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin text-crust-600" />}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminOrdersByDatePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-cream-parchment text-charcoal-900 flex flex-col items-center justify-center p-6 text-center">
          <Loader2 className="w-8 h-8 text-crust-600 animate-spin mb-3" />
          <p className="font-serif text-lg">Loading Orders Console...</p>
        </div>
      }
    >
      <AdminOrdersByDateContent />
    </Suspense>
  );
}
