'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { walletAPI } from '@/lib/api';

const WalletContext = createContext();

export function WalletProvider({ children }) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [walletBalance, setWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [isDevEditable, setIsDevEditable] = useState(true);
  const [loading, setLoading] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);

  const isStaff = isAuthenticated && (user?.role === 'baker' || user?.role === 'admin');

  const refreshWallet = useCallback(async () => {
    if (!isAuthenticated || isStaff) return;
    setLoading(true);
    try {
      const res = await walletAPI.getWallet();
      if (res.success && res.data) {
        setWalletBalance(res.data.walletBalance ?? 0);
        setTransactions(res.data.transactions || []);
        setIsDevEditable(Boolean(res.data.isDevEditable));
      }
    } catch (err) {
      console.error('Failed to refresh wallet:', err.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isStaff]);

  // Sync wallet automatically when auth state changes
  useEffect(() => {
    if (authLoading || !isAuthenticated || isStaff) return;

    let ignore = false;
    walletAPI
      .getWallet()
      .then((res) => {
        if (!ignore && res.success && res.data) {
          setWalletBalance(res.data.walletBalance ?? 0);
          setTransactions(res.data.transactions || []);
          setIsDevEditable(Boolean(res.data.isDevEditable));
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error('Wallet sync failed:', err.message);
        }
      });

    return () => {
      ignore = true;
    };
  }, [authLoading, isAuthenticated, isStaff, user?._id]);

  const effectiveBalance = isAuthenticated && !isStaff ? walletBalance : 0;
  const effectiveTransactions = isAuthenticated && !isStaff ? transactions : [];
  const effectiveModalOpen = isAuthenticated && !isStaff ? isWalletModalOpen : false;

  const topUpWallet = async (amount) => {
    const res = await walletAPI.topUp(amount);
    if (res.success && res.data) {
      setWalletBalance(res.data.walletBalance);
      if (res.data.transaction) {
        setTransactions((prev) => [res.data.transaction, ...prev].slice(0, 30));
      }
      return res.data;
    }
    throw new Error(res.message || 'Top-up failed');
  };

  const setDevBalance = async (balance) => {
    const res = await walletAPI.setDevBalance(balance);
    if (res.success && res.data) {
      setWalletBalance(res.data.walletBalance);
      if (res.data.transaction) {
        setTransactions((prev) => [res.data.transaction, ...prev].slice(0, 30));
      }
      return res.data;
    }
    throw new Error(res.message || 'Failed to update dev wallet balance');
  };

  return (
    <WalletContext.Provider
      value={{
        walletBalance: effectiveBalance,
        transactions: effectiveTransactions,
        isDevEditable,
        loading,
        isWalletModalOpen: effectiveModalOpen,
        setIsWalletModalOpen,
        refreshWallet,
        topUpWallet,
        setDevBalance,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}
