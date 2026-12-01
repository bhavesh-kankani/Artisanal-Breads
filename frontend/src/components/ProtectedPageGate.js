'use client';

import Link from 'next/link';
import { User, ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function ProtectedPageGate({
  badge = 'Account Required',
  title = 'Sign In Required',
  description = 'Please sign in with your account to view this page.',
  buttonLabel = 'Open Sign In',
}) {
  const { setIsAuthModalOpen } = useAuth();

  return (
    <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full bg-white border border-amber-900/10 rounded-3xl p-6 sm:p-8 shadow-xl shadow-amber-950/5 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-crust-700 flex items-center justify-center mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <span className="text-[10px] font-mono uppercase tracking-widest text-crust-700 font-bold block mb-1">
          {badge}
        </span>

        <h1 className="font-serif text-2xl font-bold text-charcoal-900 mb-2">
          {title}
        </h1>

        <p className="text-stone-600 text-xs sm:text-sm leading-relaxed mb-6 font-sans">
          {description}
        </p>

        <div className="space-y-3">
          <button
            onClick={() => setIsAuthModalOpen(true)}
            className="w-full py-3 px-4 bg-crust-600 hover:bg-crust-700 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-md active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
          >
            <User className="w-4 h-4" />
            <span>{buttonLabel}</span>
          </button>

          <Link
            href="/"
            className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-mono font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Storefront</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
