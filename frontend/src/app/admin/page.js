'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import AdminShell from '@/components/AdminShell';
import { adminAPI } from '@/lib/api';
import { formatINR, formatIndianDate } from '@/lib/formatters';
import { useAuth } from '@/context/AuthContext';
import {
  ShieldAlert,
  Users,
  Repeat,
  PackageCheck,
  IndianRupee,
  RefreshCw,
  Loader2,
  UserPlus,
  ShoppingBag,
  CalendarClock,
  Flame,
  ArrowRight,
  Clock,
} from 'lucide-react';

export default function AdminCustomerDashboardPage() {
  const { user, isAuthenticated } = useAuth();
  const isAdmin = isAuthenticated && user?.role === 'admin';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (!isAdmin) return;
    if (!isRefresh) setLoading(true);
    else setRefreshing(true);
    setError('');

    try {
      const res = await adminAPI.getCustomerDashboard();
      if (res.success) {
        setData(res);
      } else {
        throw new Error(res.message || 'Failed to load customer dashboard');
      }
    } catch (err) {
      setError(err.message || 'Unable to load customer analytics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    let ignore = false;

    adminAPI
      .getCustomerDashboard()
      .then((res) => {
        if (!ignore && res.success) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || 'Unable to load customer analytics');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [isAdmin]);

  const overview = data?.overview || {};
  const customers = data?.customers || [];
  const topProducts = data?.topProducts || [];
  const slotBreakdown = data?.slotBreakdown || {};

  return (
    <AdminShell
      title="Admin Console & Customer Dashboard"
      subtitle="Customer metrics & operations overview"
      actions={
        <button
          type="button"
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-200 hover:bg-amber-50 text-xs font-mono font-semibold text-stone-700 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-crust-600' : ''}`} />
          <span>Refresh Insights</span>
        </button>
      }
    >
      {/* Quick Admin Access Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/admin/bakers"
          className="group p-4 bg-white rounded-2xl border border-amber-900/10 hover:border-crust-500/40 shadow-2xs hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-crust-100 text-crust-700 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif font-bold text-sm text-charcoal-900 block">
                Add Baker Account
              </span>
              <span className="text-[11px] font-mono text-stone-500">
                Staff credentials
              </span>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-crust-600 transition-colors" />
        </Link>

        <Link
          href="/admin/products"
          className="group p-4 bg-white rounded-2xl border border-amber-900/10 hover:border-crust-500/40 shadow-2xs hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif font-bold text-sm text-charcoal-900 block">
                Products &amp; Prices
              </span>
              <span className="text-[11px] font-mono text-stone-500">
                Add loaves &amp; edit pricing
              </span>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-crust-600 transition-colors" />
        </Link>

        <Link
          href="/admin/orders"
          className="group p-4 bg-white rounded-2xl border border-amber-900/10 hover:border-crust-500/40 shadow-2xs hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif font-bold text-sm text-charcoal-900 block">
                Orders by Date
              </span>
              <span className="text-[11px] font-mono text-stone-500">
                Delivered, cancelled, returned
              </span>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-crust-600 transition-colors" />
        </Link>

        <Link
          href="/baker"
          className="group p-4 bg-charcoal-900 text-white rounded-2xl border border-stone-800 hover:bg-charcoal-800 shadow-2xs hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-crust-600 text-amber-200 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif font-bold text-sm text-white block">
                Kitchen Dashboard
              </span>
              <span className="text-[11px] font-mono text-amber-300/90">
                3:00 AM batch &amp; dispatch
              </span>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-300" />
        </Link>
      </section>

      {/* Zero-PII Guarantee Banner */}
      {/* <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-emerald-900">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            <strong>Zero-PII Privacy Mode:</strong> Names, emails, phone numbers, and street addresses are excluded from this Customer Dashboard at the API level. Customers are represented solely by anonymized reference IDs.
          </span>
        </div>
      </div> */}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center text-center">
          <Loader2 className="w-7 h-7 text-crust-600 animate-spin mb-3" />
          <p className="text-xs font-mono text-stone-500">Aggregating anonymized customer telemetry...</p>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
              <div className="flex items-center justify-between text-stone-400">
                <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
                  Total Customers
                </span>
                <Users className="w-4 h-4 text-crust-600" />
              </div>
              <span className="font-serif text-3xl font-bold text-charcoal-900 mt-1.5 block">
                {overview.totalCustomers ?? 0}
              </span>
              <span className="text-[11px] font-mono text-stone-500 mt-0.5 block">
                {overview.repeatCustomers ?? 0} repeat buyers
              </span>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
              <div className="flex items-center justify-between text-stone-400">
                <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
                  Active Subscribers
                </span>
                <Repeat className="w-4 h-4 text-amber-600" />
              </div>
              <span className="font-serif text-3xl font-bold text-crust-700 mt-1.5 block">
                {overview.activeSubscribers ?? 0}
              </span>
              <span className="text-[11px] font-mono text-stone-500 mt-0.5 block">
                Recurring morning rituals
              </span>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
              <div className="flex items-center justify-between text-stone-400">
                <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
                  Order Outcomes
                </span>
                <PackageCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <span className="font-serif text-3xl font-bold text-charcoal-900 mt-1.5 block">
                {overview.totalOrders ?? 0}
              </span>
              <span className="text-[11px] font-mono text-stone-500 mt-0.5 block">
                {overview.deliveredOrders ?? 0} delivered &bull; {overview.cancelledOrders ?? 0} cancelled &bull; {overview.returnedOrders ?? 0} returned
              </span>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-amber-900/10 shadow-2xs">
              <div className="flex items-center justify-between text-stone-400">
                <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
                  Net Revenue
                </span>
                <IndianRupee className="w-4 h-4 text-emerald-600" />
              </div>
              <span className="font-serif text-3xl font-bold text-emerald-700 mt-1.5 block">
                {formatINR(overview.totalRevenue ?? 0)}
              </span>
              <span className="text-[11px] font-mono text-stone-500 mt-0.5 block">
                Avg order: {formatINR(overview.averageOrderValue ?? 0)}
              </span>
            </div>
          </section>

          {/* Product Demand & Delivery Slot Split */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-3xl border border-amber-900/10 p-6 shadow-xs">
              <h2 className="font-serif text-lg font-bold text-charcoal-900 mb-1">
                Top Demanded Breads
              </h2>
              <p className="text-xs font-mono text-stone-500 mb-4">
                Aggregate loaf demand across non-cancelled, non-returned orders
              </p>

              {topProducts.length === 0 ? (
                <p className="text-xs font-mono text-stone-400 py-8 text-center">
                  No completed order data recorded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {topProducts.map((item, idx) => (
                    <div
                      key={item._id || idx}
                      className="flex items-center justify-between p-3 rounded-xl bg-cream-parchment/60 border border-amber-900/10 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-lg bg-crust-100 text-crust-800 font-mono font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="font-serif font-bold text-sm text-charcoal-900">
                          {item.name}
                        </span>
                      </div>
                      <div className="text-right font-mono">
                        <span className="font-bold text-crust-700 block">
                          {item.totalQuantity} loaves
                        </span>
                        <span className="text-[11px] text-stone-500">
                          {formatINR(item.totalRevenue)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-3xl border border-amber-900/10 p-6 shadow-xs">
              <h2 className="font-serif text-lg font-bold text-charcoal-900 mb-1">
                Morning Slot Preference
              </h2>
              <p className="text-xs font-mono text-stone-500 mb-4">
                Customer delivery window distribution
              </p>

              {Object.keys(slotBreakdown).length === 0 ? (
                <p className="text-xs font-mono text-stone-400 py-8 text-center">
                  No slot selections yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(slotBreakdown).map(([slot, count]) => (
                    <div
                      key={slot}
                      className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between text-xs font-mono"
                    >
                      <div className="flex items-center gap-2 text-charcoal-900">
                        <Clock className="w-4 h-4 text-crust-600" />
                        <span className="font-semibold">{slot}</span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-white text-crust-800 font-bold border border-amber-200">
                        {count} orders
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Anonymized Customer Cohorts Table */}
          <section className="bg-white rounded-3xl border border-amber-900/10 p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stone-100">
              <div>
                <h2 className="font-serif text-lg font-bold text-charcoal-900">
                  Anonymized Customer Activity
                </h2>
              </div>
              <span className="text-xs font-mono px-3 py-1 rounded-full bg-stone-100 text-stone-600">
                {customers.length} customer records
              </span>
            </div>

            {customers.length === 0 ? (
              <p className="py-10 text-center text-xs font-mono text-stone-500">
                No customer accounts found yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-400 font-mono uppercase text-[10px] tracking-wider">
                      <th className="pb-3 pr-4">Customer Ref</th>
                      <th className="pb-3 pr-4">Joined</th>
                      <th className="pb-3 pr-4 text-center">Orders</th>
                      <th className="pb-3 pr-4 text-center">Delivered</th>
                      <th className="pb-3 pr-4 text-center">Cancelled</th>
                      <th className="pb-3 pr-4 text-center">Returned</th>
                      <th className="pb-3 pr-4 text-center">Active Subs</th>
                      <th className="pb-3 pr-4">Preferred Slot</th>
                      <th className="pb-3 text-right">Net Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-mono">
                    {customers.map((c) => (
                      <tr key={c.customerRef} className="hover:bg-amber-50/40 transition-colors">
                        <td className="py-3 pr-4 font-bold text-crust-800">{c.customerRef}</td>
                        <td className="py-3 pr-4 text-stone-500">
                          {formatIndianDate(c.joinedAt)}
                        </td>
                        <td className="py-3 pr-4 text-center font-semibold text-charcoal-900">
                          {c.totalOrders}
                        </td>
                        <td className="py-3 pr-4 text-center text-emerald-700 font-semibold">
                          {c.deliveredOrders}
                        </td>
                        <td className="py-3 pr-4 text-center text-rose-700 font-semibold">
                          {c.cancelledOrders}
                        </td>
                        <td className="py-3 pr-4 text-center text-purple-700 font-semibold">
                          {c.returnedOrders}
                        </td>
                        <td className="py-3 pr-4 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-crust-800 font-bold">
                            {c.activeSubscriptions}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-stone-600">{c.preferredSlot}</td>
                        <td className="py-3 text-right font-bold text-charcoal-900">
                          {formatINR(c.totalSpent)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </AdminShell>
  );
}
