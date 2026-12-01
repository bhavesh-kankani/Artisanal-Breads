'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { X, Flame, User, Mail, Lock, Phone, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function AuthModal() {
  const router = useRouter();
  const { isAuthModalOpen, setIsAuthModalOpen, login, register, isAuthenticated, user, logout } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [formData, setFormData] = useState({
    name: '',
    identifier: '', // accepts Email or Phone in login mode
    email: '',
    phone: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isAuthModalOpen) {
        setIsAuthModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthModalOpen, setIsAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let activeUser = null;
      if (mode === 'login') {
        const idValue = formData.identifier.trim();
        const isEmail = idValue.includes('@');
        activeUser = await login({
          ...(isEmail ? { email: idValue } : { phone: idValue }),
          password: formData.password,
        });
      } else {
        activeUser = await register({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
        });
      }

      setIsAuthModalOpen(false);
      setFormData({ name: '', identifier: '', email: '', phone: '', password: '' });

      // Dynamic role-based navigation after sign in
      const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
      if (activeUser?.role === 'admin') {
        router.push('/admin');
      } else if (activeUser?.role === 'baker') {
        router.push('/baker');
      } else if (currentPath === '/baker' || currentPath.startsWith('/admin')) {
        router.push('/');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify your details.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    setIsAuthModalOpen(false);
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
    if (currentPath === '/baker' || currentPath.startsWith('/admin')) {
      router.push('/');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={() => setIsAuthModalOpen(false)}
      />

      {/* Modal Dialog Card */}
      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl border border-amber-900/10 p-6 sm:p-8 shadow-2xl overflow-hidden">

        {/* Close Button */}
        <button
          onClick={() => setIsAuthModalOpen(false)}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-500 flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Authenticated Profile Summary */}
        {isAuthenticated ? (
          <div className="text-center py-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-crust-100 text-crust-700 flex items-center justify-center mb-3">
              <User className="w-7 h-7" />
            </div>
            <h3 className="font-serif text-xl font-bold text-charcoal-900">{user?.name}</h3>
            <p className="text-xs font-mono text-stone-500 mt-1">{user?.email || user?.phone}</p>
            <span className="inline-block mt-2 text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-crust-800 font-bold">
              Role: {user?.role || 'customer'}
            </span>

            <div className="mt-8 pt-4 border-t border-stone-100 flex gap-3">
              <button
                onClick={() => setIsAuthModalOpen(false)}
                className="flex-1 py-2.5 px-4 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-mono font-medium transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-mono font-medium transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div>
            {/* Header Brand */}
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-lg bg-crust-600 flex items-center justify-center text-white">
                <Flame className="w-4 h-4 text-amber-200" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-charcoal-900 leading-tight">
                  The Artisanal Bakery
                </h3>
              </div>
            </div>

            {/* Tab Switcher */}
            <div className="flex border-b border-stone-200 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 pb-2.5 text-xs font-mono text-center font-bold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'border-b-2 border-crust-600 text-charcoal-900'
                    : 'text-stone-400 hover:text-stone-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 pb-2.5 text-xs font-mono text-center font-bold transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'border-b-2 border-crust-600 text-charcoal-900'
                    : 'text-stone-400 hover:text-stone-600'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'login' ? (
                <div>
                  <label className="block text-[11px] font-mono text-stone-500 mb-1">
                    Email or Phone Number
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={formData.identifier}
                      onChange={(e) => setFormData({ ...formData, identifier: e.target.value })}
                      placeholder="rohan@example.com or +919876543210"
                      className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500 font-sans"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-mono text-stone-500 mb-1">Full Name</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Rohan Mehta"
                        className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500 font-sans"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-stone-500 mb-1">Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="rohan@example.com"
                        className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500 font-sans"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-stone-500 mb-1">
                      Phone (For Morning Drop Updates)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500 font-sans"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500 font-sans"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 px-4 bg-crust-600 hover:bg-crust-700 disabled:bg-stone-300 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-md active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{mode === 'login' ? 'Sign In' : 'Create Customer Account'}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
