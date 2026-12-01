'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  ShoppingBag, 
  Clock, 
  Sparkles, 
  ArrowRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { DELIVERY_SLOTS } from '@/lib/formatters';

export default function CartDrawer({ onProceedToCheckout }) {
  const router = useRouter();
  const {
    cart,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalItems,
    itemsPrice,
    deliveryFee,
    totalPrice,
    amountUntilFree,
    freeDeliveryProgress,
    FREE_DELIVERY_THRESHOLD,
    deliverySlot,
    setDeliverySlot,
    dropInstructions,
    setDropInstructions,
    isDrawerOpen,
    setIsDrawerOpen,
  } = useCart();

  const drawerRef = useRef(null);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isDrawerOpen) {
        setIsDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, setIsDrawerOpen]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isDrawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isDrawerOpen]);

  return (
    <>
      {/* 1. Backdrop Overlay */}
      <div
        className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ${
          isDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsDrawerOpen(false)}
        aria-hidden="true"
      />

      {/* 2. Slide-out Drawer Panel */}
      <aside
        ref={drawerRef}
        className={`fixed top-0 right-0 bottom-0 z-50 w-full sm:w-[480px] bg-cream-parchment text-charcoal-900 shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
          isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Morning Drop Basket"
        role="dialog"
        aria-modal="true"
      >
        {/* Drawer Header */}
        <div className="p-5 border-b border-amber-900/10 bg-white/70 backdrop-blur-xs flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-crust-100 flex items-center justify-center text-crust-700">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-charcoal-900">
                Morning Drop Basket
              </h2>
              <p className="text-xs font-mono text-stone-500">
                {totalItems} {totalItems === 1 ? 'loaf' : 'loaves'} reserved for tomorrow
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsDrawerOpen(false)}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center transition-colors"
            aria-label="Close Basket"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Delivery Progress Bar */}
        <div className="px-5 py-3 bg-amber-50/80 border-b border-amber-900/10 text-xs">
          <div className="flex items-center justify-between font-mono mb-1.5">
            {amountUntilFree === 0 ? (
              <span className="font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                You unlocked FREE Dawn Delivery!
              </span>
            ) : (
              <span className="text-stone-700">
                Add <strong className="text-crust-700 font-bold">₹{amountUntilFree.toFixed(2)}</strong> more for FREE delivery
              </span>
            )}
            <span className="text-stone-400 font-mono text-[11px]">
              ₹{itemsPrice.toFixed(2)} / ₹{FREE_DELIVERY_THRESHOLD.toFixed(2)}
            </span>
          </div>

          {/* Progress Track */}
          <div className="w-full h-2 bg-amber-200/60 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                amountUntilFree === 0 ? 'bg-emerald-600' : 'bg-crust-500'
              }`}
              style={{ width: `${freeDeliveryProgress}%` }}
            />
          </div>
        </div>

        {/* Drawer Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Empty Basket View */}
          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-100 flex items-center justify-center text-crust-600">
                <ShoppingBag className="w-8 h-8 opacity-70" />
              </div>
              <h3 className="font-serif text-lg font-bold text-charcoal-900">
                Your morning basket is empty
              </h3>
              <p className="text-xs text-stone-500 mt-1 max-w-xs mx-auto">
                Select your favorite cold-fermented sourdough or brioche from tomorrow&apos;s bake.
              </p>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="mt-6 px-4 py-2 bg-charcoal-900 text-white rounded-xl text-xs font-medium hover:bg-charcoal-800 transition-colors shadow-sm"
              >
                Browse Fresh Loaves
              </button>
            </div>
          ) : (
            <>
              {/* Items List */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between text-xs font-mono text-stone-400 uppercase tracking-wider">
                  <span>Selected Loaves</span>
                  <button
                    onClick={clearCart}
                    className="text-stone-400 hover:text-rose-600 transition-colors"
                  >
                    Clear All
                  </button>
                </div>

                {cart.map((item) => (
                  <div
                    key={item.product}
                    className="flex gap-3.5 p-3 bg-white rounded-xl border border-amber-900/10 shadow-2xs items-center"
                  >
                    {/* Item Thumbnail */}
                    <img
                      src={item.imageUrl || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=300&q=80'}
                      alt={item.name}
                      className="w-16 h-16 rounded-lg object-cover bg-amber-50 shrink-0"
                    />

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-serif text-sm font-bold text-charcoal-900 truncate">
                        {item.name}
                      </h4>
                      <p className="text-xs text-crust-700 font-mono font-medium mt-0.5">
                        ₹{Number(item.price).toFixed(2)} each
                      </p>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => updateQuantity(item.product, item.quantity - 1)}
                          className="w-6 h-6 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition-colors"
                          aria-label="Decrease quantity"
                        >
                          {item.quantity === 1 ? (
                            <Trash2 className="w-3 h-3 text-rose-500" />
                          ) : (
                            <Minus className="w-3 h-3" />
                          )}
                        </button>
                        <span className="w-6 text-center text-xs font-mono font-bold text-charcoal-900">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.product, item.quantity + 1)}
                          className="w-6 h-6 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Item Total */}
                    <div className="text-right">
                      <span className="font-serif text-sm font-bold text-charcoal-900 block">
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery Slot Selection */}
              <div className="pt-3 border-t border-amber-900/10">
                <label className="block text-xs font-mono uppercase tracking-wider text-stone-500 mb-2 font-semibold">
                  Tomorrow&apos;s Morning Delivery Slot
                </label>
                <div className="grid grid-cols-1 gap-2.5">
                  {DELIVERY_SLOTS.map((slot) => {
                    const isSelected = deliverySlot === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setDeliverySlot(slot.id)}
                        className={`text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                          isSelected
                            ? 'bg-amber-50/90 border-crust-600 shadow-xs'
                            : 'bg-white border-amber-900/10 hover:border-amber-300'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'border-crust-600 bg-crust-600'
                              : 'border-stone-300 bg-white'
                          }`}
                        >
                          {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-bold text-charcoal-900">
                              {slot.title}
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-crust-100 text-crust-800">
                              {slot.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-500 mt-0.5 font-sans">
                            {slot.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Contactless Drop Instructions */}
              <div className="pt-3 border-t border-amber-900/10">
                <label
                  htmlFor="dropInstructions"
                  className="block text-xs font-mono uppercase tracking-wider text-stone-500 mb-2 font-semibold"
                >
                  Doorstep Drop Instructions
                </label>
                <textarea
                  id="dropInstructions"
                  rows={2}
                  value={dropInstructions}
                  onChange={(e) => setDropInstructions(e.target.value)}
                  placeholder="e.g. Hang in cloth bag on main gate, don't ring bell"
                  className="w-full text-xs p-3 rounded-xl border border-amber-900/15 bg-white text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-crust-500 font-sans"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[
                    'Leave on front doorstep',
                    'Leave with building security',
                    'Hang on main door handle',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDropInstructions(preset)}
                      className="text-[10px] bg-white hover:bg-amber-100/60 border border-amber-900/10 px-2 py-0.5 rounded-md font-mono text-stone-600 transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer with Price Breakdown & Checkout Action */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-amber-900/10 bg-white/90 backdrop-blur-xs space-y-3">
            <div className="space-y-1.5 text-xs font-mono text-stone-600">
              <div className="flex justify-between">
                <span>Loaves Subtotal:</span>
                <span className="font-semibold text-charcoal-900">₹{itemsPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Dawn Delivery Fee:</span>
                <span className="font-semibold">
                  {deliveryFee === 0 ? (
                    <span className="text-emerald-700 font-bold uppercase">FREE</span>
                  ) : (
                    `₹${deliveryFee.toFixed(2)}`
                  )}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-charcoal-900 pt-2 border-t border-stone-100">
                <span className="font-serif">Total for Morning Drop:</span>
                <span className="font-serif text-lg text-crust-700">₹{totalPrice.toFixed(2)}</span>
              </div>
            </div>

            {/* Checkout Action Button */}
            <button
              onClick={() => {
                setIsDrawerOpen(false);
                if (onProceedToCheckout) {
                  onProceedToCheckout();
                } else {
                  router.push('/checkout');
                }
              }}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-crust-600 hover:bg-crust-700 text-white rounded-xl text-sm font-medium transition-all shadow-md shadow-crust-950/20 active:scale-98"
            >
              <span>Proceed to Morning Drop</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-stone-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Baked fresh at 3:00 AM &bull; Contactless Doorstep Drop</span>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
