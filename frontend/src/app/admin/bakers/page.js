'use client';

import { useState, useEffect } from 'react';
import AdminShell from '@/components/AdminShell';
import { adminAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { formatIndianDate } from '@/lib/formatters';
import {
  UserPlus,
  Mail,
  Phone,
  Lock,
  MapPin,
  ChefHat,
  Clock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Users,
} from 'lucide-react';

const INITIAL_BAKER_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  employeeCode: '',
  specialty: '',
  station: 'Stone Deck Oven',
  shift: '03:00 AM - 11:00 AM',
  experienceYears: '2',
  notes: '',
  street: '',
  apartment: '',
  city: '',
  postalCode: '',
  contactPhone: '',
};

export default function AdminBakersPage() {
  const { user, isAuthenticated } = useAuth();
  const isAdmin = isAuthenticated && user?.role === 'admin';

  const [bakers, setBakers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState(INITIAL_BAKER_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    let ignore = false;

    adminAPI
      .listBakers()
      .then((res) => {
        if (!ignore && res.success) {
          setBakers(res.data || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || 'Failed to load baker directory');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [isAdmin]);

  const updateField = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password.trim(),
        bakerProfile: {
          employeeCode: formData.employeeCode.trim(),
          specialty: formData.specialty.trim(),
          station: formData.station.trim(),
          shift: formData.shift.trim(),
          experienceYears: Number(formData.experienceYears) || 0,
          notes: formData.notes.trim(),
        },
        defaultAddress: {
          street: formData.street.trim(),
          apartment: formData.apartment.trim(),
          city: formData.city.trim(),
          postalCode: formData.postalCode.trim(),
          contactPhone: (formData.contactPhone || formData.phone).trim(),
        },
      };

      const res = await adminAPI.createBaker(payload);
      if (res.success && res.data) {
        setBakers((prev) => [res.data, ...prev]);
        setSuccessMsg(res.message || 'Baker account created successfully.');
        setFormData(INITIAL_BAKER_FORM);
      }
    } catch (err) {
      setError(err.message || 'Could not create baker account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell
      title="Baker Staff Accounts"
      subtitle="Create new baker accounts with kitchen station, shift, and full contact details"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create Baker Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-3xl border border-amber-900/10 p-6 shadow-xs space-y-5"
        >
          <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
            <div className="w-10 h-10 rounded-xl bg-crust-100 text-crust-700 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-charcoal-900">
                Add New Baker Account
              </h2>
              <p className="text-[11px] font-mono text-stone-500">
                Grants Kitchen Dashboard access (role: baker)
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Identity & Login Credentials */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-stone-500 font-bold">
              1. Account Credentials
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={updateField('name')}
                  placeholder="e.g. Kabir Deshmukh"
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={updateField('email')}
                    placeholder="kabir.baker@artisanal.com"
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={updateField('phone')}
                    placeholder="+91 98201 55443"
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  Initial Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={formData.password}
                    onChange={updateField('password')}
                    placeholder="Min 6 characters"
                    className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Kitchen Profile Details */}
          <div className="space-y-3 pt-2 border-t border-stone-100">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-stone-500 font-bold flex items-center gap-1.5">
              <ChefHat className="w-3.5 h-3.5 text-crust-600" />
              2. Kitchen Role &amp; Shift Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  Employee / Staff Code
                </label>
                <input
                  type="text"
                  value={formData.employeeCode}
                  onChange={updateField('employeeCode')}
                  placeholder="e.g. BKR-014"
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  Baking Specialty
                </label>
                <input
                  type="text"
                  value={formData.specialty}
                  onChange={updateField('specialty')}
                  placeholder="e.g. Wild Sourdough & Rye Levain"
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  Kitchen Station
                </label>
                <input
                  type="text"
                  value={formData.station}
                  onChange={updateField('station')}
                  placeholder="e.g. Stone Deck Oven 1"
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  Shift Schedule
                </label>
                <input
                  type="text"
                  value={formData.shift}
                  onChange={updateField('shift')}
                  placeholder="03:00 AM - 11:00 AM"
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  Years of Experience
                </label>
                <input
                  type="number"
                  min={0}
                  value={formData.experienceYears}
                  onChange={updateField('experienceYears')}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-stone-500 mb-1">
                  Kitchen Notes
                </label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={updateField('notes')}
                  placeholder="Certifications, morning dispatch duties..."
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                />
              </div>
            </div>
          </div>

          {/* Residential Address & Emergency Contact */}
          <div className="space-y-3 pt-2 border-t border-stone-100">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-stone-500 font-bold flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-crust-600" />
              3. Staff Address &amp; Contact Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={formData.street}
                  onChange={updateField('street')}
                  placeholder="Street / Locality"
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
                />
              </div>
              <input
                type="text"
                value={formData.apartment}
                onChange={updateField('apartment')}
                placeholder="Apartment / Unit"
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
              <input
                type="text"
                value={formData.city}
                onChange={updateField('city')}
                placeholder="City"
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
              <input
                type="text"
                value={formData.postalCode}
                onChange={updateField('postalCode')}
                placeholder="PIN Code"
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
              <input
                type="tel"
                value={formData.contactPhone}
                onChange={updateField('contactPhone')}
                placeholder="Emergency Contact Phone"
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-crust-600 hover:bg-crust-700 disabled:bg-stone-300 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            <span>{submitting ? 'Creating Baker Account...' : 'Create Baker Account'}</span>
          </button>
        </form>

        {/* Registered Bakers List */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-amber-900/10 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-crust-600" />
              <h2 className="font-serif text-lg font-bold text-charcoal-900">
                Active Kitchen Bakers
              </h2>
            </div>
            <span className="text-xs font-mono bg-amber-100 text-crust-800 px-2.5 py-0.5 rounded-full font-bold">
              {bakers.length}
            </span>
          </div>

          {loading ? (
            <div className="py-10 flex flex-col items-center justify-center">
              <Loader2 className="w-6 h-6 text-crust-600 animate-spin mb-2" />
              <p className="text-xs font-mono text-stone-500">Loading baker staff...</p>
            </div>
          ) : bakers.length === 0 ? (
            <p className="py-8 text-center text-xs font-mono text-stone-500">
              No baker accounts registered yet.
            </p>
          ) : (
            <div className="space-y-3">
              {bakers.map((baker) => (
                <article
                  key={baker._id}
                  className="p-4 rounded-2xl border border-amber-900/10 bg-cream-parchment/60 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-serif font-bold text-sm text-charcoal-900">
                        {baker.name}
                      </h3>
                      <p className="font-mono text-[11px] text-stone-500">
                        {baker.email || baker.phone}
                        {baker.phone && baker.email ? ` • ${baker.phone}` : ''}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-crust-100 text-crust-800 font-bold">
                      {baker.bakerProfile?.employeeCode || 'BAKER'}
                    </span>
                  </div>

                  {(baker.bakerProfile?.specialty ||
                    baker.bakerProfile?.station ||
                    baker.bakerProfile?.shift) && (
                    <div className="pt-2 border-t border-amber-900/10 space-y-1 font-mono text-[11px] text-stone-700">
                      {baker.bakerProfile?.specialty && (
                        <div>
                          <strong>Specialty:</strong> {baker.bakerProfile.specialty}
                        </div>
                      )}
                      {baker.bakerProfile?.station && (
                        <div>
                          <strong>Station:</strong> {baker.bakerProfile.station}
                          {baker.bakerProfile?.experienceYears > 0
                            ? ` (${baker.bakerProfile.experienceYears} yrs exp)`
                            : ''}
                        </div>
                      )}
                      {baker.bakerProfile?.shift && (
                        <div className="flex items-center gap-1 text-stone-600">
                          <Clock className="w-3 h-3 text-crust-600" />
                          <span>{baker.bakerProfile.shift}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {baker.defaultAddress?.city && (
                    <div className="text-[11px] font-mono text-stone-500 flex items-start gap-1">
                      <MapPin className="w-3 h-3 mt-0.5 shrink-0 text-stone-400" />
                      <span>
                        {[
                          baker.defaultAddress.street,
                          baker.defaultAddress.apartment,
                          baker.defaultAddress.city,
                          baker.defaultAddress.postalCode,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </div>
                  )}

                  <div className="text-[10px] font-mono text-stone-400">
                    Added {formatIndianDate(baker.createdAt)}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
