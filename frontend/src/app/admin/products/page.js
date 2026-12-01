'use client';

import { useState, useEffect } from 'react';
import AdminShell from '@/components/AdminShell';
import { productsAPI } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { formatINR } from '@/lib/formatters';
import {
  Plus,
  ShoppingBag,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Save,
  Clock,
  Flame,
} from 'lucide-react';

const PRODUCT_CATEGORIES = [
  { id: 'sourdough', label: 'Sourdough' },
  { id: 'brioche', label: 'Brioche' },
  { id: 'baguette', label: 'Baguette' },
  { id: 'bagel', label: 'Bagel' },
  { id: 'pastry', label: 'Pastry' },
];

const INITIAL_PRODUCT_FORM = {
  name: '',
  category: 'sourdough',
  price: '',
  fermentationHours: '24',
  dailyBatchLimit: '30',
  description: '',
  ingredients: '',
  allergens: 'Gluten',
  imageUrl: '',
  isAvailable: true,
};

export default function AdminProductsPage() {
  const { user, isAuthenticated } = useAuth();
  const isAdmin = isAuthenticated && user?.role === 'admin';

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [formData, setFormData] = useState(INITIAL_PRODUCT_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Inline price/availability editing map
  const [priceDrafts, setPriceDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    if (!isAdmin) return;
    let ignore = false;

    productsAPI
      .getAdminAll()
      .then((res) => {
        if (!ignore && res.success) {
          const list = res.data || [];
          setProducts(list);
          const drafts = {};
          list.forEach((p) => {
            drafts[p._id] = String(p.price);
          });
          setPriceDrafts(drafts);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || 'Failed to load products');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [isAdmin]);

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const res = await productsAPI.create({
        name: formData.name.trim(),
        category: formData.category,
        price: Number(formData.price),
        fermentationHours: Number(formData.fermentationHours) || 0,
        dailyBatchLimit: Number(formData.dailyBatchLimit) || 30,
        description: formData.description.trim(),
        ingredients: formData.ingredients,
        allergens: formData.allergens,
        imageUrl: formData.imageUrl.trim(),
        isAvailable: formData.isAvailable,
      });

      if (res.success && res.data) {
        setProducts((prev) => [res.data, ...prev]);
        setPriceDrafts((prev) => ({
          ...prev,
          [res.data._id]: String(res.data.price),
        }));
        setSuccessMsg(res.message || 'Product added to bakery catalog.');
        setFormData(INITIAL_PRODUCT_FORM);
      }
    } catch (err) {
      setError(err.message || 'Failed to add product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSavePrice = async (productId) => {
    const draftValue = Number(priceDrafts[productId]);
    if (!Number.isFinite(draftValue) || draftValue < 0) {
      alert('Please enter a valid non-negative price.');
      return;
    }

    setSavingId(productId);
    try {
      const res = await productsAPI.update(productId, { price: draftValue });
      if (res.success && res.data) {
        setProducts((prev) => prev.map((p) => (p._id === productId ? res.data : p)));
        setPriceDrafts((prev) => ({
          ...prev,
          [productId]: String(res.data.price),
        }));
      }
    } catch (err) {
      alert(err.message || 'Failed to update product price');
    } finally {
      setSavingId(null);
    }
  };

  const handleToggleAvailability = async (product) => {
    setSavingId(product._id);
    try {
      const res = await productsAPI.update(product._id, {
        isAvailable: !product.isAvailable,
      });
      if (res.success && res.data) {
        setProducts((prev) => prev.map((p) => (p._id === product._id ? res.data : p)));
      }
    } catch (err) {
      alert(err.message || 'Failed to update availability');
    } finally {
      setSavingId(null);
    }
  };

  const filteredProducts =
    categoryFilter === 'all'
      ? products
      : products.filter((p) => p.category === categoryFilter);

  return (
    <AdminShell
      title="Products & Pricing Management"
      subtitle="Add new artisanal breads, set loaf prices, and control daily availability"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add Product Form */}
        <form
          onSubmit={handleCreateProduct}
          className="lg:col-span-5 bg-white rounded-3xl border border-amber-900/10 p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-3 border-b border-stone-100 pb-3">
            <div className="w-10 h-10 rounded-xl bg-crust-100 text-crust-700 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-charcoal-900">
                Add New Bread Product
              </h2>
              <p className="text-[11px] font-mono text-stone-500">
                Published directly to the storefront catalog
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">
              Bread Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Honey Oat Country Loaf"
              className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-stone-500 mb-1">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-stone-500 mb-1">
                Price (₹ INR) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={0}
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="e.g. 360"
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500 font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-stone-500 mb-1">
                Fermentation (Hours)
              </label>
              <input
                type="number"
                min={0}
                value={formData.fermentationHours}
                onChange={(e) => setFormData({ ...formData, fermentationHours: e.target.value })}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-stone-500 mb-1">
                Daily Batch Limit
              </label>
              <input
                type="number"
                min={1}
                value={formData.dailyBatchLimit}
                onChange={(e) => setFormData({ ...formData, dailyBatchLimit: e.target.value })}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">
              Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe crust, crumb, fermentation, and flavor notes..."
              className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono text-stone-500 mb-1">
              Ingredients (comma-separated)
            </label>
            <input
              type="text"
              value={formData.ingredients}
              onChange={(e) => setFormData({ ...formData, ingredients: e.target.value })}
              placeholder="Stoneground Wheat, Rolled Oats, Raw Honey, Sea Salt"
              className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-stone-500 mb-1">
                Allergens (comma-separated)
              </label>
              <input
                type="text"
                value={formData.allergens}
                onChange={(e) => setFormData({ ...formData, allergens: e.target.value })}
                placeholder="Gluten, Dairy"
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-stone-500 mb-1">
                Image URL (Optional)
              </label>
              <input
                type="text"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="/images/products/..."
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-crust-500"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-mono text-stone-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={formData.isAvailable}
              onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
              className="rounded border-stone-300 text-crust-600 focus:ring-crust-500"
            />
            <span>Available for tomorrow&apos;s morning drop immediately</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-crust-600 hover:bg-crust-700 disabled:bg-stone-300 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>{submitting ? 'Adding Product...' : 'Add Product & Price'}</span>
          </button>
        </form>

        {/* Product Catalog & Quick Price Editor */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-amber-900/10 p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-crust-600" />
              <h2 className="font-serif text-lg font-bold text-charcoal-900">
                Bakery Catalog ({filteredProducts.length})
              </h2>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1 rounded-full text-[11px] font-mono cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-charcoal-900 text-white font-bold'
                    : 'bg-stone-100 text-stone-600 hover:bg-amber-50'
                }`}
              >
                All
              </button>
              {PRODUCT_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono cursor-pointer ${
                    categoryFilter === cat.id
                      ? 'bg-charcoal-900 text-white font-bold'
                      : 'bg-stone-100 text-stone-600 hover:bg-amber-50'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center">
              <Loader2 className="w-6 h-6 text-crust-600 animate-spin mb-2" />
              <p className="text-xs font-mono text-stone-500">Loading bakery catalog...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <p className="py-10 text-center text-xs font-mono text-stone-500">
              No products in this category yet.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map((product) => {
                const isSaving = savingId === product._id;
                const draftPrice = priceDrafts[product._id] ?? String(product.price);
                const priceChanged = Number(draftPrice) !== Number(product.price);

                return (
                  <article
                    key={product._id}
                    className="p-4 rounded-2xl border border-amber-900/10 bg-cream-parchment/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <img
                        src={
                          product.imageUrl ||
                          'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=200&q=80'
                        }
                        alt={product.name}
                        className="w-14 h-14 rounded-xl object-cover shrink-0 bg-amber-100"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-serif font-bold text-sm text-charcoal-900">
                            {product.name}
                          </h3>
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-amber-100 text-crust-800 font-bold">
                            {product.category}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-stone-500 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-crust-600" />
                            {product.fermentationHours || 0}h
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Flame className="w-3 h-3 text-crust-600" />
                            {product.dailyBatchLimit}/day
                          </span>
                          <span className="font-semibold text-charcoal-900">
                            Current: {formatINR(product.price)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Inline Price & Availability Controls */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1 bg-white border border-stone-200 rounded-xl px-2 py-1">
                        <span className="text-xs font-mono text-stone-400">₹</span>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={draftPrice}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [product._id]: e.target.value,
                            }))
                          }
                          aria-label={`Price for ${product.name}`}
                          className="w-20 text-xs font-mono font-bold text-charcoal-900 focus:outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={isSaving || !priceChanged}
                        onClick={() => handleSavePrice(product._id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-charcoal-900 hover:bg-charcoal-800 disabled:bg-stone-200 disabled:text-stone-400 text-white text-[11px] font-mono font-bold cursor-pointer"
                      >
                        {isSaving ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Save className="w-3 h-3" />
                        )}
                        <span>Save</span>
                      </button>

                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleToggleAvailability(product)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold border cursor-pointer transition-colors ${
                          product.isAvailable
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {product.isAvailable ? 'Available' : 'Sold Out'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
