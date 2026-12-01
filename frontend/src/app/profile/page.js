'use client';

import { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import CartDrawer from '@/components/CartDrawer';
import ProtectedPageGate from '@/components/ProtectedPageGate';
import { useAuth } from '@/context/AuthContext';
import { formatIndianDate } from '@/lib/formatters';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Lock,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';

function ProfileForm({ user, updateProfile }) {
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    password: '',
    street: user?.defaultAddress?.street || '',
    apartment: user?.defaultAddress?.apartment || '',
    city: user?.defaultAddress?.city || '',
    postalCode: user?.defaultAddress?.postalCode || '',
    contactPhone: user?.defaultAddress?.contactPhone || '',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSaving(true);

    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        defaultAddress: {
          street: formData.street.trim(),
          apartment: formData.apartment.trim(),
          city: formData.city.trim(),
          postalCode: formData.postalCode.trim(),
          contactPhone: formData.contactPhone.trim(),
        },
      };

      if (formData.password.trim()) {
        payload.password = formData.password.trim();
      }

      await updateProfile(payload);
      setFormData((prev) => ({ ...prev, password: '' }));
      setSuccessMsg('Your profile and default delivery address have been updated.');
    } catch (err) {
      setError(err.message || 'Unable to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Status Feedback Banners */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Personal Information Card */}
      <div className="bg-white rounded-3xl border border-amber-900/10 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-stone-100 pb-4 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-crust-100 text-crust-700 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-charcoal-900">
                Personal &amp; Account Details
              </h2>
              <p className="text-[11px] font-mono text-stone-500">
                Member since {formatIndianDate(user?.createdAt)}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider px-3 py-1 rounded-full bg-amber-100 text-crust-800 font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-crust-600" />
            Role: {user?.role || 'customer'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input
                type="text"
                required
                value={formData.name}
                onChange={handleChange('name')}
                placeholder="e.g. Ananya Iyer"
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input
                type="email"
                value={formData.email}
                onChange={handleChange('email')}
                placeholder="ananya@example.com"
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input
                type="tel"
                value={formData.phone}
                onChange={handleChange('phone')}
                placeholder="+91 98765 43210"
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">
              New Password (Optional)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input
                type="password"
                minLength={6}
                value={formData.password}
                onChange={handleChange('password')}
                placeholder="Leave blank to keep existing"
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Saved Delivery Address Section */}
      <div className="bg-white rounded-3xl border border-amber-900/10 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-crust-100 text-crust-700 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif text-lg font-bold text-charcoal-900">
              Default Doorstep Delivery Address
            </h2>
            <p className="text-[11px] font-mono text-stone-500">
              Automatically pre-filled whenever you place a morning drop order
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">
              House / Street / Locality
            </label>
            <input
              type="text"
              value={formData.street}
              onChange={handleChange('street')}
              placeholder="e.g. 42, 12th Main Road, Indiranagar"
              className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-mono text-stone-500 mb-1">
                Flat / Floor / Wing
              </label>
              <input
                type="text"
                value={formData.apartment}
                onChange={handleChange('apartment')}
                placeholder="e.g. Flat 402, Lotus Residency"
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-stone-500 mb-1">
                City
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={handleChange('city')}
                placeholder="e.g. Bengaluru"
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-stone-500 mb-1">
                PIN Code
              </label>
              <input
                type="text"
                value={formData.postalCode}
                onChange={handleChange('postalCode')}
                placeholder="e.g. 560038"
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">
              Delivery Rider Contact Phone
            </label>
            <input
              type="tel"
              value={formData.contactPhone}
              onChange={handleChange('contactPhone')}
              placeholder="e.g. +91 98765 43210"
              className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
            />
          </div>
        </div>
      </div>

      {/* Save CTA */}
      <div className="flex items-center justify-end gap-3">
        <Link
          href="/"
          className="px-5 py-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-mono font-medium transition-colors"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 bg-crust-600 hover:bg-crust-700 disabled:bg-stone-300 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-md active:scale-98 flex items-center gap-2 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Saving Profile...' : 'Save Profile Changes'}</span>
        </button>
      </div>
    </form>
  );
}

export default function ProfilePage() {
  const { user, isAuthenticated, loading: authLoading, updateProfile } = useAuth();
  const isStaff = isAuthenticated && (user?.role === 'baker' || user?.role === 'admin');

  return (
    <div className="min-h-screen bg-cream-parchment flex flex-col">
      <Header />
      {!isStaff && <CartDrawer />}

      {authLoading ? (
        <main className="flex-1 flex flex-col items-center justify-center p-6">
          <Loader2 className="w-8 h-8 text-crust-600 animate-spin mb-3" />
          <p className="font-mono text-xs text-stone-500">Loading your bakery profile...</p>
        </main>
      ) : !isAuthenticated ? (
        <ProtectedPageGate
          badge="Profile Access"
          title="Sign In to View Profile"
          description="Sign in to view and update your personal details and default doorstep delivery address."
        />
      ) : (
        <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 w-full">
          <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-stone-500 hover:text-crust-700 mb-2 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Storefront</span>
              </Link>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900">
                My Bakery Profile
              </h1>
              <p className="text-xs sm:text-sm font-mono text-stone-500 mt-1">
                Manage your account credentials and saved doorstep address
              </p>
            </div>
          </div>

          <ProfileForm key={user?._id} user={user} updateProfile={updateProfile} />
        </main>
      )}
    </div>
  );
}
