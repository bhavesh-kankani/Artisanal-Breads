'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { FREE_DELIVERY_THRESHOLD, calculateDeliveryFee } from '@/lib/formatters';

const CartContext = createContext();

const DEFAULT_SLOT = '06:00 AM - 07:15 AM';
const DEFAULT_INSTRUCTIONS = 'Leave on front doorstep';

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();

  // Always initialize empty on SSR & initial mount to prevent hydration mismatch
  const [cart, setCart] = useState([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [loadedScope, setLoadedScope] = useState(null);

  // Morning Drop delivery preferences (also scoped per user)
  const [deliverySlot, setDeliverySlot] = useState(DEFAULT_SLOT);
  const [dropInstructions, setDropInstructions] = useState(DEFAULT_INSTRUCTIONS);

  const currentScope = user?._id || 'guest';

  // 1. Load user-scoped cart & preferences whenever auth finishes or active user changes
  useEffect(() => {
    if (authLoading) return;

    const cartKey = `artisanal_cart_${currentScope}`;
    const prefsKey = `artisanal_prefs_${currentScope}`;

    try {
      // Clear any legacy global cart key from older builds
      localStorage.removeItem('artisanal_cart');

      const savedCartRaw = localStorage.getItem(cartKey);
      let nextCart = savedCartRaw ? JSON.parse(savedCartRaw) : [];

      const isStaffUser = user?.role === 'baker' || user?.role === 'admin';

      // If a customer just signed in with guest items in their basket, merge them cleanly
      if (currentScope !== 'guest' && !isStaffUser) {
        const guestCartRaw = localStorage.getItem('artisanal_cart_guest');
        if (guestCartRaw) {
          const guestItems = JSON.parse(guestCartRaw);
          if (Array.isArray(guestItems) && guestItems.length > 0) {
            guestItems.forEach((guestItem) => {
              const existing = nextCart.find((c) => c.product === guestItem.product);
              if (existing) {
                existing.quantity += guestItem.quantity;
              } else {
                nextCart.push(guestItem);
              }
            });
            localStorage.setItem(cartKey, JSON.stringify(nextCart));
          }
          localStorage.removeItem('artisanal_cart_guest');
        }
      }

      const savedPrefsRaw = localStorage.getItem(prefsKey);
      const savedPrefs = savedPrefsRaw ? JSON.parse(savedPrefsRaw) : null;

      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCart(isStaffUser ? [] : nextCart);
      setDeliverySlot(savedPrefs?.deliverySlot || DEFAULT_SLOT);
      setDropInstructions(savedPrefs?.dropInstructions || DEFAULT_INSTRUCTIONS);
      if (isStaffUser) {
        setIsDrawerOpen(false);
      }
    } catch (e) {
      console.error('Failed to load user-scoped cart:', e);
      setCart([]);
    } finally {
      setLoadedScope(currentScope);
    }
  }, [authLoading, currentScope, user?.role]);

  // 2. Persist cart & preferences strictly to the currently loaded user's storage key
  useEffect(() => {
    if (authLoading || loadedScope !== currentScope) return;

    const cartKey = `artisanal_cart_${currentScope}`;
    const prefsKey = `artisanal_prefs_${currentScope}`;

    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
      localStorage.setItem(
        prefsKey,
        JSON.stringify({ deliverySlot, dropInstructions })
      );
    } catch (e) {
      console.error('Failed to save user-scoped cart:', e);
    }
  }, [cart, deliverySlot, dropInstructions, loadedScope, currentScope, authLoading]);

  // 3. Cart Actions
  const addToCart = (product, quantity = 1) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.product === product._id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.product === product._id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [
        ...prevCart,
        {
          product: product._id,
          name: product.name,
          price: product.price,
          imageUrl: product.imageUrl,
          fermentationHours: product.fermentationHours,
          quantity: quantity,
        },
      ];
    });
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.product === productId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const removeFromCart = (productId) => {
    setCart((prevCart) => prevCart.filter((item) => item.product !== productId));
  };

  const clearCart = () => {
    setCart([]);
  };

  // 4. Derived Computations using shared pricing rules (FREE >= ₹800, else ₹50)
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const itemsPrice = Number(cart.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2));
  const deliveryFee = cart.length === 0 ? 0 : calculateDeliveryFee(itemsPrice);
  const amountUntilFree = Number(Math.max(0, FREE_DELIVERY_THRESHOLD - itemsPrice).toFixed(2));
  const freeDeliveryProgress = Math.min(100, (itemsPrice / FREE_DELIVERY_THRESHOLD) * 100);
  const totalPrice = Number((itemsPrice + deliveryFee).toFixed(2));

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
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
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
