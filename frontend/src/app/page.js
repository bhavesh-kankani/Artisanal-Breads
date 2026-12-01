'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import CutoffBanner from '@/components/CutoffBanner';
import BreadCard from '@/components/BreadCard';
import CartDrawer from '@/components/CartDrawer';
import { productsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Sparkles, Loader2, RefreshCw, Flame, HeartHandshake, ArrowRight } from 'lucide-react';

const emptySubscribe = () => () => {};

const CATEGORIES = [
  { id: 'all', label: 'All Breads' },
  { id: 'sourdough', label: 'Sourdoughs' },
  { id: 'brioche', label: 'Brioche' },
  { id: 'baguette', label: 'Baguettes' },
  { id: 'bagel', label: 'Boiled Bagels' },
  { id: 'pastry', label: 'Pastries' },
];

export default function StorefrontPage() {
  const { user, isAuthenticated } = useAuth();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isStaff = mounted && isAuthenticated && (user?.role === 'baker' || user?.role === 'admin');

  // Fetch bakery catalog from Express backend
  const loadProducts = () => {
    setLoading(true);
    setError(null);
    productsAPI.getAll()
      .then((response) => {
        setProducts(response.data || []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Unable to connect to the bakery oven catalog');
        setLoading(false);
      });
  };

  useEffect(() => {
    let ignore = false;
    productsAPI.getAll()
      .then((response) => {
        if (!ignore) {
          setProducts(response.data || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || 'Unable to connect to the bakery oven catalog');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Filter products by selected category
  const filteredProducts =
    selectedCategory === 'all'
      ? products
      : products.filter((item) => item.category === selectedCategory);

  return (
    <div className="min-h-screen flex flex-col bg-cream-parchment relative">
      {/* 0. Ambient Artisanal Bread Watermark Background (Softly visible behind everything) */}
      <div
        className="fixed inset-0 pointer-events-none z-0 opacity-[0.07] bg-center bg-cover"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1589367920969-ab8e050bbb04?auto=format&fit=crop&w=1920&q=80')`,
          backgroundAttachment: 'fixed'
        }}
      />

      {/* 1. Top Cutoff Countdown Banner */}
      <div className="relative z-10">
        <CutoffBanner />
      </div>

      {/* 2. Artisanal Navigation Header */}
      <Header />

      {/* 3. Hero Section with atmospheric bread texture */}
      <section className="relative z-10 overflow-hidden py-10 sm:py-14 border-b border-amber-900/10">
        {/* Hero Bread Background Overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center pointer-events-none opacity-20 mix-blend-multiply"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1920&q=80')`
          }}
        />
        {/* Soft Vignette Gradient to keep text crisp and readable */}
        <div className="absolute inset-0 bg-gradient-to-b from-amber-100/50 via-cream-parchment/80 to-cream-parchment pointer-events-none" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          {/* Ritual Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-crust-100/90 border border-crust-300 text-crust-800 text-xs font-mono font-medium mb-4 shadow-sm backdrop-blur-sm">
            <Flame className="w-3.5 h-3.5 text-crust-600 animate-pulse" />
            36-Hour Wild Yeast Fermentation &bull; Baked at 3:00 AM
          </div>

          {/* Refined Headline Size */}
          <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-charcoal-900 tracking-tight leading-snug">
            Warm Artisanal Bread, <br className="hidden sm:inline" />
            <span className="text-crust-600 italic font-normal">Delivered at Dawn.</span>
          </h1>

          <p className="mt-3 text-stone-600 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Reserve your morning sourdough before tonight&apos;s cutoff. Hand-shaped using stoneground flour, spring water, and wild starter.
          </p>

          {/* Quick Value Props */}
          <div className="mt-6 flex flex-wrap justify-center gap-5 text-xs font-mono text-stone-600">
            <div className="flex items-center gap-1.5 bg-white/70 px-2.5 py-1 rounded-full border border-amber-900/5 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              No Commercial Yeast
            </div>
            <div className="flex items-center gap-1.5 bg-white/70 px-2.5 py-1 rounded-full border border-amber-900/5 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-crust-500"></span>
              Stone-Deck Baked
            </div>
            <div className="flex items-center gap-1.5 bg-white/70 px-2.5 py-1 rounded-full border border-amber-900/5 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              Contactless Porch Drop
            </div>
          </div>

          {/* Role-Dynamic Staff Callout Banner */}
          {isStaff && (
            <div className="mt-7 inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 rounded-2xl bg-charcoal-900 text-white shadow-md border border-stone-800 text-xs font-mono">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Staff Mode Active ({user?.name?.split(' ')[0]} &bull; {user?.role?.toUpperCase()})
              </span>
              {user?.role === 'admin' && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 bg-amber-500 hover:bg-amber-400 text-charcoal-900 px-3 py-1 rounded-lg font-bold transition-colors"
                >
                  <span>Open Admin Console</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
              <Link
                href="/baker"
                className="inline-flex items-center gap-1 bg-crust-600 hover:bg-crust-500 text-white px-3 py-1 rounded-lg font-bold transition-colors"
              >
                <span>Open Kitchen Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 4. Storefront Product Catalog Section */}
      <main className="relative z-10 flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">

        {/* Category Filter Pills */}
        <div className="flex items-center justify-between gap-4 flex-wrap pb-8 border-b border-amber-900/10">
          <div>
            <h2 className="font-serif text-2xl font-bold text-charcoal-900">
              Tomorrow Morning&apos;s Bake
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 font-mono mt-0.5">
              Select your loaves for the 6:30 AM drop
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-medium transition-all duration-200 whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? 'bg-charcoal-900 text-white shadow-md shadow-charcoal-900/15'
                    : 'bg-white/80 text-stone-600 hover:bg-amber-100/60 border border-amber-900/10'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="py-24 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 text-crust-600 animate-spin mb-4" />
            <p className="font-serif text-lg text-charcoal-900">Checking oven batch schedules...</p>
            <p className="text-xs text-stone-500 font-mono mt-1">Connecting to Express bakery API</p>
          </div>
        )}

        {/* Error State with Retry Button */}
        {!loading && error && (
          <div className="my-12 p-8 max-w-md mx-auto bg-white rounded-2xl border border-rose-200 text-center shadow-sm">
            <p className="text-rose-600 font-medium text-sm mb-2">{error}</p>
            <p className="text-stone-500 text-xs mb-6">
              Ensure your Express backend is running on <code className="bg-stone-100 px-1 py-0.5 rounded">http://localhost:5000</code>.
            </p>
            <button
              onClick={loadProducts}
              className="inline-flex items-center gap-2 px-4 py-2 bg-crust-600 hover:bg-crust-700 text-white text-xs font-medium rounded-xl shadow-sm transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Connection
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="py-20 text-center max-w-md mx-auto">
            <p className="font-serif text-xl text-charcoal-900">All loaves reserved for this category.</p>
            <p className="text-xs text-stone-500 font-mono mt-2">
              Try selecting another category or check back after the evening proofing cycle.
            </p>
          </div>
        )}

        {/* Responsive Product Grid */}
        {!loading && !error && filteredProducts.length > 0 && (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredProducts.map((product) => (
              <BreadCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </main>

      {/* 5. Artisanal Footer */}
      <footer className="border-t border-amber-900/10 bg-white/50 py-12 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
          <div>
            <span className="font-serif text-lg font-bold text-charcoal-900 block">
              The Artisanal Bakery Engine
            </span>
            <p className="text-xs text-stone-500 font-mono mt-1">
              Bake Cycle: 03:00 AM &bull; Morning Drop: 06:00 AM &ndash; 08:30 AM
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-stone-400">
            <HeartHandshake className="w-4 h-4 text-crust-500" />
            Crafted for pure wild-yeast sourdough rituals
          </div>
        </div>
      </footer>

      {/* 6. Slide-out Morning Drop Cart Drawer (Hidden for Baker & Admin roles) */}
      {!isStaff && <CartDrawer />}
    </div>
  );
}