'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  ChevronDown,
  Package,
  RefreshCw,
  LogOut,
  UserCog,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const PROTECTED_PATHS = ['/baker', '/admin', '/profile', '/orders', '/subscriptions'];

export default function UserMenu({ isStaff }) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    setIsOpen(false);
    logout();
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
    if (PROTECTED_PATHS.some((p) => currentPath.startsWith(p))) {
      router.push('/');
    }
  };

  const firstName = user?.name?.split(' ')[0] || 'Account';

  return (
    <div className="relative" ref={menuRef}>
      {/* Profile Dropdown Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="text-xs sm:text-sm font-medium text-stone-200 hover:text-amber-300 transition-colors flex items-center gap-1.5 py-1.5 px-3 rounded-lg hover:bg-white/10 cursor-pointer"
      >
        <div className="w-6 h-6 rounded-full bg-crust-600/40 border border-amber-400/40 flex items-center justify-center text-amber-300">
          <User className="w-3.5 h-3.5" />
        </div>
        <span className="hidden sm:inline">
          {firstName}
          {isStaff ? ` (${user.role})` : ''}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-stone-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-amber-300' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 bg-white text-charcoal-900 rounded-2xl border border-amber-900/15 shadow-xl shadow-black/20 overflow-hidden z-50"
        >
          {/* User Identity Header */}
          <div className="px-4 py-3 bg-amber-50/80 border-b border-amber-900/10">
            <p className="font-serif text-sm font-bold text-charcoal-900 truncate">
              {user?.name}
            </p>
            <p className="text-[11px] font-mono text-stone-500 truncate mt-0.5">
              {user?.email || user?.phone}
            </p>
            <span className="inline-block mt-1.5 text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-crust-100 text-crust-800 font-bold">
              {user?.role || 'customer'}
            </span>
          </div>

          {/* Menu Links */}
          <div className="p-1.5 space-y-0.5 font-sans text-xs">
            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-stone-700 hover:bg-amber-50 hover:text-crust-800 transition-colors font-medium"
            >
              <UserCog className="w-4 h-4 text-crust-600" />
              <span>Profile</span>
            </Link>

            {user?.role === 'admin' ? (
              <Link
                href="/admin"
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-stone-700 hover:bg-amber-50 hover:text-crust-800 transition-colors font-medium"
              >
                <BarChart3 className="w-4 h-4 text-crust-600" />
                <span>Customer Dashboard</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/orders"
                  role="menuitem"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-stone-700 hover:bg-amber-50 hover:text-crust-800 transition-colors font-medium"
                >
                  <Package className="w-4 h-4 text-crust-600" />
                  <span>My orders</span>
                </Link>

                <Link
                  href="/subscriptions"
                  role="menuitem"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-stone-700 hover:bg-amber-50 hover:text-crust-800 transition-colors font-medium"
                >
                  <RefreshCw className="w-4 h-4 text-crust-600" />
                  <span>My subscriptions</span>
                </Link>
              </>
            )}
          </div>

          {/* Logout Footer */}
          <div className="p-1.5 border-t border-stone-100">
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-rose-700 hover:bg-rose-50 transition-colors text-xs font-medium cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-rose-600" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
