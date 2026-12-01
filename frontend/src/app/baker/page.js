'use client';

import { useState, useEffect, Suspense } from 'react';
import Header from '@/components/Header';
import CartDrawer from '@/components/CartDrawer';
import ProtectedPageGate from '@/components/ProtectedPageGate';
import {
  Flame,
  Calendar,
  Truck,
  CheckCircle2,
  RefreshCw,
  Loader2,
  MapPin,
  Layers,
  Phone,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ordersAPI, subscriptionsAPI } from '@/lib/api';

// Format Date helper
function getTomorrowDateStr() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split('T')[0];
}

function getTodayDateStr() {
  return new Date().toISOString().split('T')[0];
}

function BakerDashboardContent() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const isBakerOrAdmin = isAuthenticated && (user?.role === 'baker' || user?.role === 'admin');

  // Selected date defaults to tomorrow's morning drop
  const [selectedDate, setSelectedDate] = useState(() => getTomorrowDateStr());
  const [batchData, setBatchData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [runningBatch, setRunningBatch] = useState(false);
  const [batchRunNotice, setBatchRunNotice] = useState('');

  // Fetch batch sheet from backend
  const loadBatchSheet = async (isPolling = false) => {
    if (!isBakerOrAdmin) return;
    if (!isPolling) setLoading(true);
    else setRefreshing(true);
    setError('');

    try {
      const res = await ordersAPI.getBatchSheet(selectedDate);
      if (res.success) {
        setBatchData(res);
      } else {
        throw new Error(res.message || 'Failed to load batch sheet');
      }
    } catch (err) {
      if (!isPolling) {
        setError(err.message || 'Unable to fetch kitchen batch sheet');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    if (!isBakerOrAdmin) return;

    ordersAPI.getBatchSheet(selectedDate)
      .then((res) => {
        if (!ignore && res.success) {
          setBatchData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || 'Unable to fetch kitchen batch sheet');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [selectedDate, isBakerOrAdmin]);

  const handleRunMidnightBatch = async () => {
    setRunningBatch(true);
    setBatchRunNotice('');
    try {
      const res = await subscriptionsAPI.processMidnightBatch();
      setBatchRunNotice(res.message);
      await loadBatchSheet(true);
    } catch (err) {
      setBatchRunNotice(`Batch trigger error: ${err.message}`);
    } finally {
      setRunningBatch(false);
    }
  };

  // Update order kitchen status
  const handleStatusUpdate = async (orderId, newStatus) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await ordersAPI.updateStatus(orderId, newStatus);
      if (res.success && res.data) {
        setBatchData((prev) => {
          if (!prev) return prev;
          const updatedOrders = prev.orders.map((o) =>
            o._id === orderId
              ? {
                  ...o,
                  status: newStatus,
                  deliveredAt: newStatus === 'delivered' ? new Date() : o.deliveredAt,
                }
              : o
          );
          return { ...prev, orders: updatedOrders };
        });
      }
    } catch (err) {
      alert(`Status update failed: ${err.message}`);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // -------------------------------------------------------------
  // LOADING SESSION STATE
  // -------------------------------------------------------------
  if (authLoading) {
    return (
      <div className="min-h-screen bg-cream-parchment flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <Loader2 className="w-8 h-8 text-crust-600 animate-spin mb-3" />
          <p className="font-mono text-xs text-stone-500">Verifying kitchen staff session...</p>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // ROLE-BASED ACCESS GATE (Uses the reusable ProtectedPageGate)
  // -------------------------------------------------------------
  if (!isBakerOrAdmin) {
    return (
      <div className="min-h-screen bg-cream-parchment flex flex-col">
        <Header />
        <CartDrawer />
        <ProtectedPageGate
          badge="Kitchen Staff Access Only"
          title={isAuthenticated ? 'Customer Account Active' : 'Sign In Required'}
          description={
            isAuthenticated
              ? `You are currently signed in as ${user?.name} (${user?.role}). The 3:00 AM Bakehouse Dashboard is restricted to baker or admin roles.`
              : 'Please sign in with your Kitchen Staff account to access the 3:00 AM baking batch sheet and dispatch manifest.'
          }
          buttonLabel={isAuthenticated ? 'Switch to Staff Account' : 'Open Unified Sign In'}
        />
      </div>
    );
  }

  // -------------------------------------------------------------
  // MAIN BAKER KITCHEN DASHBOARD
  // -------------------------------------------------------------
  const orders = batchData?.orders || [];
  const loafSummary = batchData?.loafSummary || [];
  const totalLoavesOverall = batchData?.totalLoavesOverall || 0;

  // Status breakdown counters
  const placedCount = orders.filter((o) => o.status === 'placed').length;
  const inOvenCount = orders.filter((o) => o.status === 'in_the_oven').length;
  const outForDropCount = orders.filter((o) => o.status === 'out_for_drop').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  return (
    <div className="min-h-screen bg-cream-parchment flex flex-col text-charcoal-900">

      {/* 1. Unified Role-Aware Header */}
      <Header />
      {!['baker', 'admin'].includes(user?.role) && <CartDrawer />}

      {/* 2. Kitchen Control Sub-bar + Date Picker */}
      <section className="bg-white border-b border-amber-900/10 py-4 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-crust-600" />
              <span className="font-mono text-xs uppercase tracking-wider text-stone-500 font-bold">
                Baking Manifest Date:
              </span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="font-mono text-xs px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-crust-500 font-semibold"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedDate(getTodayDateStr())}
                className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                  selectedDate === getTodayDateStr()
                    ? 'bg-charcoal-900 text-white font-bold'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(getTomorrowDateStr())}
                className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                  selectedDate === getTomorrowDateStr()
                    ? 'bg-crust-600 text-white font-bold'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Tomorrow Morning (3:00 AM)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunMidnightBatch}
              disabled={runningBatch}
              className="text-xs font-mono text-amber-200 bg-charcoal-900 hover:bg-charcoal-800 flex items-center gap-1.5 py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
              title="Run 12:00 AM automated subscription order check"
            >
              {runningBatch ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
              ) : (
                <Flame className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>Run 12 AM Subscriptions</span>
            </button>

            <button
              onClick={() => loadBatchSheet(true)}
              disabled={refreshing}
              className="text-xs font-mono text-stone-700 hover:text-crust-700 bg-stone-100 hover:bg-amber-50 flex items-center gap-1.5 py-1.5 px-3 rounded-lg border border-stone-200 transition-colors cursor-pointer"
              title="Refresh batch sheet"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-crust-600' : ''}`} />
              <span>Refresh Manifest</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3. Dashboard KPI Counters */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        {batchRunNotice && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-crust-900 text-xs font-mono">
            {batchRunNotice}
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
            {error}
          </div>
        )}

        {/* KPI Cards Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
            <span className="text-[11px] font-mono uppercase tracking-wider text-stone-400 block font-bold">
              Total Loaves to Bake
            </span>
            <span className="font-serif text-3xl font-bold text-crust-700 mt-1 block">
              {totalLoavesOverall}
            </span>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
            <span className="text-[11px] font-mono uppercase tracking-wider text-stone-400 block font-bold">
              Morning Orders
            </span>
            <span className="font-serif text-3xl font-bold text-charcoal-900 mt-1 block">
              {orders.length}
            </span>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
            <span className="text-[11px] font-mono uppercase tracking-wider text-amber-600 block font-bold">
              In Oven / Proofing
            </span>
            <span className="font-serif text-3xl font-bold text-amber-700 mt-1 block">
              {placedCount + inOvenCount}
            </span>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
            <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-600 block font-bold">
              Dispatched / Delivered
            </span>
            <span className="font-serif text-3xl font-bold text-emerald-700 mt-1 block">
              {outForDropCount + deliveredCount}
            </span>
          </div>
        </div>

        {/* 4. Morning Baking Batch Sheet Table (Aggregation Engine) */}
        <section className="bg-white rounded-3xl border border-amber-900/10 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-stone-100 flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-crust-100 text-crust-700 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-bold text-charcoal-900">
                  Morning Baking Batch Sheet (3:00 AM Bake)
                </h2>
                <p className="text-xs text-stone-500 font-mono">
                  Loaves required per recipe for date: <strong className="text-crust-700">{selectedDate}</strong>
                </p>
              </div>
            </div>

            <span className="text-xs font-mono bg-stone-100 text-stone-600 px-3 py-1 rounded-full">
              Aggregation Pipeline Active
            </span>
          </div>

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-6 h-6 text-crust-600 animate-spin mb-2" />
              <p className="text-xs font-mono text-stone-500">Querying Order.aggregate() batch sheet...</p>
            </div>
          ) : loafSummary.length === 0 ? (
            <div className="py-12 text-center text-stone-500 font-mono text-xs">
              No loaves scheduled for this date. Customers can reserve loaves until the 10:00 PM cutoff.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left font-sans text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-stone-400 font-mono uppercase text-[10px] tracking-wider">
                    <th className="pb-3 font-semibold">Artisanal Bread / Recipe</th>
                    <th className="pb-3 font-semibold text-center">Loaves to Shape &amp; Bake</th>
                    <th className="pb-3 font-semibold">Oven Deck Assignment</th>
                    <th className="pb-3 font-semibold text-right">Production Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 font-mono">
                  {loafSummary.map((item) => (
                    <tr key={item._id} className="hover:bg-amber-50/40 transition-colors">
                      <td className="py-3 font-sans font-bold text-charcoal-900 text-sm">
                        {item.breadName}
                      </td>
                      <td className="py-3 text-center">
                        <span className="inline-block px-3 py-1 rounded-lg bg-crust-100 text-crust-800 font-bold text-base">
                          {item.totalLoavesToBake}
                        </span>
                      </td>
                      <td className="py-3 text-stone-600 text-xs">
                        Deck 1 &bull; Steam Injection at 260&deg;C
                      </td>
                      <td className="py-3 text-right">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                          <Flame className="w-3 h-3 text-crust-600" />
                          Ready for 3:00 AM Bake
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 5. Dispatch Control Board (Live Order Manifest) */}
        <section className="bg-white rounded-3xl border border-amber-900/10 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6 flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-crust-100 text-crust-700 flex items-center justify-center">
                <Truck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-bold text-charcoal-900">
                  Morning Drop Dispatch Manifest
                </h2>
                <p className="text-xs text-stone-500 font-mono">
                  Advance customer orders through the kitchen workflow
                </p>
              </div>
            </div>

            <span className="text-xs font-mono text-stone-500">
              {orders.length} Total Deliveries Scheduled
            </span>
          </div>

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-6 h-6 text-crust-600 animate-spin mb-2" />
              <p className="text-xs font-mono text-stone-500">Loading delivery manifest...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center text-stone-500 font-mono text-xs">
              No delivery manifests scheduled for {selectedDate}.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orders.map((order) => {
                const isUpdating = updatingOrderId === order._id;

                return (
                  <div
                    key={order._id}
                    className="p-5 rounded-2xl border border-amber-900/10 bg-cream-parchment/60 flex flex-col justify-between space-y-4 shadow-2xs hover:shadow-sm transition-shadow"
                  >
                    {/* Top Row: Customer & Slot */}
                    <div>
                      <div className="flex items-center justify-between gap-2 border-b border-amber-900/10 pb-2.5">
                        <div>
                          <span className="font-bold text-charcoal-900 text-sm block">
                            {order.user?.name || 'Customer'}
                          </span>
                          <span className="text-[11px] font-mono text-stone-500 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-stone-400" />
                            {order.deliveryAddress?.contactPhone || order.user?.phone || 'N/A'}
                          </span>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-100 text-crust-800 font-bold block">
                            {order.deliverySlot}
                          </span>
                          <span className="text-[10px] font-mono text-stone-400 mt-0.5 block">
                            #{order._id?.slice(-6).toUpperCase()}
                            {order.isSubscription && ' • SUB'}
                          </span>
                        </div>
                      </div>

                      {/* Address & Drop Instruction */}
                      <div className="my-2.5 font-mono text-xs text-stone-700 space-y-1">
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                          <span className="font-sans font-medium text-xs">
                            {order.deliveryAddress?.street}
                            {order.deliveryAddress?.apartment ? `, ${order.deliveryAddress?.apartment}` : ''}, {order.deliveryAddress?.city} - {order.deliveryAddress?.postalCode}
                          </span>
                        </div>

                        {order.dropInstructions && (
                          <p className="text-[11px] italic bg-white/80 p-2 rounded-lg border border-amber-900/5 text-stone-600 font-sans">
                            &ldquo;{order.dropInstructions}&rdquo;
                          </p>
                        )}
                      </div>

                      {/* Items */}
                      <div className="mt-3 pt-2 border-t border-amber-900/10 space-y-1">
                        {order.orderItems?.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-xs font-mono">
                            <span className="text-charcoal-900">
                              <strong className="text-crust-700">{item.quantity}&times;</strong> {item.name}
                            </span>
                            <span className="text-stone-500 font-medium">₹{(item.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Action Bar: Advance Workflow State */}
                    <div className="pt-3 border-t border-amber-900/10 flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <span className="text-[10px] uppercase font-mono tracking-wider text-stone-400 block">
                          Current Status
                        </span>
                        <span
                          className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                            order.status === 'placed'
                              ? 'bg-amber-100 text-amber-900'
                              : order.status === 'in_the_oven'
                              ? 'bg-orange-100 text-orange-900 animate-pulse'
                              : order.status === 'out_for_drop'
                              ? 'bg-sky-100 text-sky-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {order.status.replace(/_/g, ' ').toUpperCase()}
                        </span>
                      </div>

                      {/* Advance Button */}
                      <div className="flex items-center gap-1.5">
                        {order.status === 'placed' && (
                          <button
                            onClick={() => handleStatusUpdate(order._id, 'in_the_oven')}
                            disabled={isUpdating}
                            className="px-3.5 py-1.5 bg-crust-600 hover:bg-crust-700 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-xs flex items-center gap-1.5 active:scale-95 cursor-pointer"
                          >
                            {isUpdating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Flame className="w-3.5 h-3.5" />}
                            <span>Slide to Oven</span>
                          </button>
                        )}

                        {order.status === 'in_the_oven' && (
                          <button
                            onClick={() => handleStatusUpdate(order._id, 'out_for_drop')}
                            disabled={isUpdating}
                            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-xs flex items-center gap-1.5 active:scale-95 cursor-pointer"
                          >
                            {isUpdating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Truck className="w-3.5 h-3.5" />}
                            <span>Dispatch Cyclist</span>
                          </button>
                        )}

                        {order.status === 'out_for_drop' && (
                          <button
                            onClick={() => handleStatusUpdate(order._id, 'delivered')}
                            disabled={isUpdating}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-xs flex items-center gap-1.5 active:scale-95 cursor-pointer"
                          >
                            {isUpdating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            <span>Mark Delivered</span>
                          </button>
                        )}

                        {order.status === 'delivered' && (
                          <span className="text-xs font-mono text-emerald-700 font-bold flex items-center gap-1 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Completed
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function BakerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-cream-parchment text-charcoal-900 flex flex-col items-center justify-center p-6 text-center">
          <Loader2 className="w-8 h-8 text-crust-600 animate-spin mb-3" />
          <p className="font-serif text-lg">Initializing Kitchen Bakehouse Console...</p>
        </div>
      }
    >
      <BakerDashboardContent />
    </Suspense>
  );
}
