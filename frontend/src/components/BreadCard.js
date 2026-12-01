'use client';

import { useState, useSyncExternalStore } from 'react';
import { Clock, Flame, Check, Plus, AlertCircle } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

const emptySubscribe = () => () => {};

export default function BreadCard({ product }) {
  const { addToCart, cart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const [justAdded, setJustAdded] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const isStaff = mounted && isAuthenticated && (user?.role === 'baker' || user?.role === 'admin');

  // Check how many of this bread are currently in the customer's cart
  const cartItem = cart.find((item) => item.product === product._id);
  const currentQuantityInCart = !isStaff && cartItem ? cartItem.quantity : 0;

  const handleAdd = () => {
    addToCart(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 900);
  };

  return (
    <article className="group bg-white rounded-xl border border-amber-900/10 overflow-hidden shadow-xs hover:shadow-lg hover:shadow-amber-900/10 transition-all duration-300 flex flex-col justify-between">

      {/* Product Image & Badges */}
      <div className="relative aspect-[16/11] w-full overflow-hidden bg-amber-50">
        <img
          src={product.imageUrl || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80'}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80';
          }}
        />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
          {/* Fermentation Tag */}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-charcoal-900/90 text-amber-200 backdrop-blur-md shadow-xs">
            <Clock className="w-3 h-3 text-crust-400" />
            {product.fermentationHours > 0
              ? `${product.fermentationHours}h Ferment`
              : 'Fresh Bake'}
          </span>

          {/* Daily Batch Limit */}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-amber-100/95 text-amber-900 border border-amber-300/80 backdrop-blur-md shadow-xs">
            <Flame className="w-2.5 h-2.5 text-crust-600" />
            {product.dailyBatchLimit || 30}/day
          </span>
        </div>

        {/* In-Cart Pill Badge */}
        {currentQuantityInCart > 0 && (
          <div suppressHydrationWarning className="absolute bottom-2.5 right-2.5 bg-crust-600 text-white text-[11px] font-mono font-bold px-2 py-0.5 rounded-full shadow-md flex items-center gap-1">
            <span suppressHydrationWarning>{currentQuantityInCart} in basket</span>
          </div>
        )}
      </div>

      {/* Product Details */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Category Tag */}
          <span className="text-[10px] font-mono uppercase tracking-wider text-crust-600 font-semibold block mb-0.5">
            {product.category || 'Artisanal'}
          </span>

          {/* Title */}
          <h3 className="font-serif text-base sm:text-lg font-bold text-charcoal-900 leading-snug group-hover:text-crust-700 transition-colors">
            {product.name}
          </h3>

          {/* Description */}
          <p className="text-stone-600 text-xs mt-1.5 line-clamp-2 leading-relaxed font-sans">
            {product.description}
          </p>

          {/* Ingredients & Allergens preview */}
          {product.ingredients && product.ingredients.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1">
              {product.ingredients.slice(0, 3).map((ingredient, i) => (
                <span
                  key={i}
                  className="text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-mono"
                >
                  {ingredient}
                </span>
              ))}
              {product.ingredients.length > 3 && (
                <span className="text-[10px] text-stone-400 font-mono self-center">
                  +{product.ingredients.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Bottom Price & Action Row */}
        <div className="mt-4 pt-3 border-t border-amber-900/10 flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-stone-400 block font-mono">
              Per Loaf
            </span>
            <span className="font-serif text-lg sm:text-xl font-bold text-charcoal-900">
              ₹{Number(product.price).toFixed(2)}
            </span>
          </div>

          {isStaff ? (
            <span className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-crust-800 font-mono text-[11px] font-medium">
              {user?.role === 'admin' ? 'Catalog Item' : 'Kitchen Menu'}
            </span>
          ) : (
            <button
              onClick={handleAdd}
              disabled={!product.isAvailable}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-medium text-xs transition-all duration-200 active:scale-95 shadow-xs cursor-pointer ${
                !product.isAvailable
                  ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                  : justAdded
                  ? 'bg-emerald-600 text-white shadow-emerald-900/20'
                  : 'bg-crust-600 hover:bg-crust-700 text-white shadow-crust-900/20'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Added!</span>
                </>
              ) : !product.isAvailable ? (
                <>
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Sold Out</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add to Drop</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}