'use client';

import { useSyncExternalStore, Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShoppingBag, Flame, Sparkles, User, Store, Wallet, ShieldCheck } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import UserMenu from '@/components/UserMenu';
import { formatINR } from '@/lib/formatters';

const emptySubscribe = () => () => {};

function HeaderNavActions({
  isAdmin,
  isStaff,
  isAuthenticated,
  totalItems,
  walletBalance,
  mounted,
  setIsAuthModalOpen,
  setIsWalletModalOpen,
  setIsDrawerOpen,
}) {
  const pathname = usePathname();

  return (
    <div className="flex items-center gap-2 sm:gap-3.5">
      {/* Show Storefront link when staff is inside Kitchen or Admin Console */}
      {isStaff && (pathname === '/baker' || pathname?.startsWith('/admin')) && (
        <Link
          href="/"
          className="text-xs sm:text-sm font-medium text-stone-300 hover:text-amber-300 transition-colors flex items-center gap-1.5 py-1.5 px-3 rounded-lg hover:bg-white/10"
        >
          <Store className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">Storefront</span>
        </Link>
      )}

      {/* Admin Console Link: ONLY visible for admin */}
      {isAdmin && (
        <Link
          href="/admin"
          className={`text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 py-1.5 px-3 rounded-lg ${
            pathname?.startsWith('/admin')
              ? 'bg-crust-600/30 text-amber-300 border border-crust-500/40'
              : 'text-stone-300 hover:text-amber-300 hover:bg-white/10'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">Admin Console</span>
          <span className="sm:hidden">Admin</span>
        </Link>
      )}

      {/* Kitchen Dashboard Link: ONLY visible for baker or admin */}
      {isStaff && (
        <Link
          href="/baker"
          className={`text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 py-1.5 px-3 rounded-lg ${
            pathname === '/baker'
              ? 'bg-crust-600/30 text-amber-300 border border-crust-500/40'
              : 'text-stone-300 hover:text-amber-300 hover:bg-white/10'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">Kitchen Dashboard</span>
          <span className="sm:hidden">Kitchen</span>
        </Link>
      )}

      {/* Wallet Button: Visible for authenticated non-staff customer accounts only */}
      {mounted && isAuthenticated && !isStaff && (
        <button
          type="button"
          onClick={() => setIsWalletModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-stone-800/90 hover:bg-stone-700 border border-amber-500/30 text-xs font-mono font-semibold text-amber-200 transition-all cursor-pointer active:scale-95"
          aria-label="Open Bakery Wallet"
        >
          <Wallet className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden md:inline text-stone-200">Wallet</span>
          <span className="text-amber-300 font-bold">{formatINR(walletBalance)}</span>
        </button>
      )}

      {/* Logged-in User Dropdown Menu OR Guest Sign In Trigger */}
      {mounted && isAuthenticated ? (
        <UserMenu isStaff={isStaff} />
      ) : (
        <button
          onClick={() => setIsAuthModalOpen(true)}
          className="text-xs sm:text-sm font-medium text-stone-300 hover:text-amber-300 transition-colors flex items-center gap-1.5 py-1.5 px-3 rounded-lg hover:bg-white/10 cursor-pointer"
        >
          <User className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">Sign In</span>
        </button>
      )}

      {/* Basket Trigger: Hidden for Baker and Admin accounts */}
      {!isStaff && (
        <button
          onClick={() => setIsDrawerOpen(true)}
          className="relative flex items-center gap-2.5 px-4 py-2.5 bg-crust-600 hover:bg-crust-500 text-white rounded-full text-sm font-medium transition-all shadow-md shadow-amber-950/40 active:scale-95 cursor-pointer"
          aria-label="View Morning Drop Basket"
        >
          <ShoppingBag className="w-4 h-4 text-amber-200" />
          <span className="hidden sm:inline font-sans">Basket</span>

          <span
            suppressHydrationWarning
            key={mounted ? totalItems : 0}
            className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold rounded-full transition-transform ${
              mounted && totalItems > 0
                ? 'bg-white text-charcoal-900 animate-bounce'
                : 'bg-charcoal-900/60 text-amber-200'
            }`}
          >
            {mounted ? totalItems : 0}
          </span>
        </button>
      )}
    </div>
  );
}

export default function Header() {
  const { totalItems, setIsDrawerOpen } = useCart();
  const { user, isAuthenticated, setIsAuthModalOpen } = useAuth();
  const { walletBalance, setIsWalletModalOpen } = useWallet();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const isAdmin = mounted && isAuthenticated && user?.role === 'admin';
  const isStaff = mounted && isAuthenticated && (user?.role === 'baker' || user?.role === 'admin');

  return (
    <header className="sticky top-0 z-40 bg-charcoal-900/95 backdrop-blur-md border-b border-stone-800 text-white shadow-lg shadow-black/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand */}
        <Link href="/" className="group flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-crust-500 to-crust-700 flex items-center justify-center text-white shadow-md shadow-amber-900/30 group-hover:scale-105 transition-transform duration-200">
            <Flame className="w-6 h-6 text-amber-200" />
          </div>
          <div>
            <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-white block leading-tight group-hover:text-amber-200 transition-colors">
              The Artisanal Bakery
            </span>
            <span className="text-[11px] sm:text-xs font-mono uppercase tracking-widest text-amber-400/90 block">
              Sourdough &bull; Morning Drop
            </span>
          </div>
        </Link>

        {/* Role-Aware Navigation Actions */}
        <Suspense fallback={<div className="h-10 w-32" />}>
          <HeaderNavActions
            isAdmin={isAdmin}
            isStaff={isStaff}
            isAuthenticated={isAuthenticated}
            totalItems={totalItems}
            walletBalance={walletBalance}
            mounted={mounted}
            setIsAuthModalOpen={setIsAuthModalOpen}
            setIsWalletModalOpen={setIsWalletModalOpen}
            setIsDrawerOpen={setIsDrawerOpen}
          />
        </Suspense>
      </div>
    </header>
  );
}
