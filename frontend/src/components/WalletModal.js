'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  X,
  Wallet,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Wrench,
} from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import {
  formatINR,
  formatIndianDate,
  formatIndianTime,
  WALLET_REASON_LABELS,
} from '@/lib/formatters';

const QUICK_TOPUP_AMOUNTS = [250, 500, 1000, 2000];

function WalletModalContent({
  walletBalance,
  transactions,
  isDevEditable,
  setIsWalletModalOpen,
  topUpWallet,
  setDevBalance,
}) {
  const [topUpInput, setTopUpInput] = useState('500');
  const [devBalanceInput, setDevBalanceInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const handleClose = useCallback(() => {
    setFeedback({ type: '', message: '' });
    setIsWalletModalOpen(false);
  }, [setIsWalletModalOpen]);

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleClose]);

  const handleTopUp = async (amountValue) => {
    setFeedback({ type: '', message: '' });
    setSubmitting(true);
    try {
      const amount = Number(amountValue);
      await topUpWallet(amount);
      setFeedback({ type: 'success', message: `Added ${formatINR(amount)} to your wallet.` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Top-up failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDevBalanceSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });
    setSubmitting(true);
    try {
      const val = Number(devBalanceInput);
      await setDevBalance(val);
      setFeedback({
        type: 'success',
        message: `Dev balance set to ${formatINR(val)}.`,
      });
      setDevBalanceInput('');
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Dev balance update failed' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={handleClose}
      />

      {/* Modal Panel */}
      <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl border border-amber-900/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-charcoal-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-crust-600 flex items-center justify-center text-amber-100 shadow-md">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 block">
                Artisanal Bakery Wallet
              </span>
              <h2 className="font-serif text-2xl font-bold text-white">
                {formatINR(walletBalance)}
              </h2>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-stone-300 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close Wallet Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {feedback.message && (
            <div
              className={`p-3 rounded-xl border text-xs font-mono flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* 1. Add Money Section */}
          <div className="space-y-3">
            <label className="block text-xs font-mono uppercase tracking-wider text-stone-500 font-bold">
              Add Money to Wallet
            </label>

            <div className="grid grid-cols-4 gap-2">
              {QUICK_TOPUP_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleTopUp(amt)}
                  className="py-2 px-2 rounded-xl border border-amber-900/15 bg-amber-50/70 hover:bg-crust-600 hover:text-white text-crust-900 font-mono text-xs font-bold transition-colors cursor-pointer"
                >
                  +₹{amt}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                step="1"
                value={topUpInput}
                onChange={(e) => setTopUpInput(e.target.value)}
                placeholder="Enter custom ₹ amount"
                className="flex-1 text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500 font-mono"
              />
              <button
                type="button"
                disabled={submitting || !topUpInput || Number(topUpInput) <= 0}
                onClick={() => handleTopUp(topUpInput)}
                className="px-4 py-2.5 bg-crust-600 hover:bg-crust-700 disabled:bg-stone-300 text-white rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>Add Money</span>
              </button>
            </div>
          </div>

          {/* 2. Development Mode Balance Editor */}
          {isDevEditable && (
            <form
              onSubmit={handleDevBalanceSave}
              className="p-4 rounded-2xl bg-amber-50/60 border border-amber-300/60 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-crust-800 font-bold">
                  <Wrench className="w-3.5 h-3.5 text-crust-600" />
                  Dev Mode: Set Exact Balance
                </span>
                <span className="text-[10px] font-mono text-stone-500">Default: ₹10,000</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={devBalanceInput}
                  onChange={(e) => setDevBalanceInput(e.target.value)}
                  placeholder="e.g. 0, 100, or 10000"
                  className="flex-1 text-xs p-2 rounded-xl border border-amber-200 bg-white focus:outline-none focus:ring-2 focus:ring-crust-500 font-mono"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3.5 py-2 bg-charcoal-900 hover:bg-charcoal-800 text-white rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer"
                >
                  Set Balance
                </button>
              </div>
            </form>
          )}

          {/* 3. Recent Transactions */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono uppercase tracking-wider text-stone-500 font-bold">
              Recent Wallet Activity
            </h3>

            {transactions.length === 0 ? (
              <p className="text-xs font-mono text-stone-400 py-6 text-center bg-stone-50 rounded-xl">
                No wallet transactions recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 border border-stone-100 rounded-2xl overflow-hidden max-h-56 overflow-y-auto">
                {transactions.map((tx) => {
                  const isCredit = tx.type === 'credit';
                  return (
                    <div
                      key={tx._id}
                      className="p-3 bg-white flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            isCredit
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-charcoal-900 truncate">
                            {WALLET_REASON_LABELS[tx.reason] || tx.description || tx.reason}
                          </p>
                          <span className="text-[10px] font-mono text-stone-400 block">
                            {formatIndianDate(tx.createdAt, { month: 'short', day: 'numeric' })} &bull;{' '}
                            {formatIndianTime(tx.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`font-mono font-bold block ${
                            isCredit ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatINR(tx.amount)}
                        </span>
                        <span className="text-[10px] font-mono text-stone-400">
                          Bal: {formatINR(tx.balanceAfter)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WalletModal() {
  const wallet = useWallet();

  // Unmount modal contents whenever closed so transient feedback resets cleanly
  if (!wallet.isWalletModalOpen) return null;

  return <WalletModalContent {...wallet} />;
}
