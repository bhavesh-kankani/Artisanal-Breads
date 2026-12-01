'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Header from '@/components/Header';
import ProtectedPageGate from '@/components/ProtectedPageGate';
import { useAuth } from '@/context/AuthContext';
import {
  BarChart3,
  UserPlus,
  ShoppingBag,
  CalendarClock,
  Flame,
  ShieldCheck,
  Loader2,
} from 'lucide-react';

const ADMIN_TABS = [
  { href: '/admin', label: 'Customers Dashboard', icon: BarChart3 },
  { href: '/admin/bakers', label: 'Baker Accounts', icon: UserPlus },
  { href: '/admin/products', label: 'Products & Prices', icon: ShoppingBag },
  { href: '/admin/orders', label: 'Orders by Date', icon: CalendarClock },
  { href: '/baker', label: 'Kitchen Dashboard', icon: Flame },
];

export default function AdminShell({ title, subtitle, actions = null, children }) {
  const pathname = usePathname();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const isAdmin = isAuthenticated && user?.role === 'admin';

  if (authLoading) {
    return (
      <div className="min-h-screen bg-cream-parchment flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <Loader2 className="w-8 h-8 text-crust-600 animate-spin mb-3" />
          <p className="font-mono text-xs text-stone-500">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-cream-parchment flex flex-col">
        <Header />
        <ProtectedPageGate
          badge="Administrator Access Only"
          title={isAuthenticated ? 'Admin Role Required' : 'Admin Sign In Required'}
          description={
            isAuthenticated
              ? `You are currently signed in as ${user?.name} (${user?.role}). The Bakery Admin Console is restricted to admin accounts.`
              : 'Please sign in with an administrator account to manage bakers, products, orders, and anonymized customer insights.'
          }
          buttonLabel={isAuthenticated ? 'Switch to Admin Account' : 'Sign In as Admin'}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-parchment flex flex-col text-charcoal-900">
      <Header />

      {/* Admin Portal Sub-Navigation */}
      <section className="bg-white border-b border-amber-900/10 px-4 sm:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-charcoal-900 text-amber-300 shadow-xs'
                      : 'bg-stone-100 text-stone-700 hover:bg-amber-50 hover:text-crust-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </nav>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-crust-800 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-crust-600" />
            Admin Mode
          </span>
        </div>
      </section>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm font-mono text-stone-500 mt-1">{subtitle}</p>
            )}
          </div>
          {actions}
        </div>

        {children}
      </main>
    </div>
  );
}
