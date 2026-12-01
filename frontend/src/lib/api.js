/**
 * THE ARTISANAL BAKERY API CLIENT
 * Handles authorization tokens, JSON requests, and unified error responses.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

/**
 * Generic Fetch Wrapper
 */
export async function apiFetch(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;

  let token = null;
  if (typeof window !== 'undefined') {
    token = localStorage.getItem('bakery_token');
  }

  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  try {
    const res = await fetch(url, config);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.message || `Request failed with status ${res.status}`);
    }

    return data;
  } catch (error) {
    const isNetworkError =
      error instanceof TypeError && error.message === 'Failed to fetch';
    const finalError = isNetworkError
      ? new Error(
          `Cannot reach bakery API (${API_BASE}). Make sure the backend server is running on port 5000 and try again.`
        )
      : error;

    console.warn(`API Error on [${options.method || 'GET'} ${endpoint}]:`, finalError.message);
    throw finalError;
  }
}

// -------------------------------------------------------------
// Authentication & Profile Endpoints
// -------------------------------------------------------------
export const authAPI = {
  register: (userData) =>
    apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  login: (credentials) =>
    apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  getMe: () => apiFetch('/auth/me'),

  updateMe: (profileData) =>
    apiFetch('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(profileData),
    }),
};

// -------------------------------------------------------------
// Products Endpoints
// -------------------------------------------------------------
export const productsAPI = {
  getAll: () => apiFetch('/products'),
  getBySlug: (slug) => apiFetch(`/products/${slug}`),
  getAdminAll: () => apiFetch('/products/admin/all'),
  create: (productData) =>
    apiFetch('/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    }),
  update: (id, productData) =>
    apiFetch(`/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(productData),
    }),
};

// -------------------------------------------------------------
// Orders Endpoints
// -------------------------------------------------------------
export const ordersAPI = {
  create: (orderData) =>
    apiFetch('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    }),

  getMyOrders: (status) => {
    const query = status && status !== 'all' ? `?status=${status}` : '';
    return apiFetch(`/orders/my${query}`);
  },

  getOrderById: (id) => apiFetch(`/orders/${id}`),

  cancelOrder: (id) =>
    apiFetch(`/orders/${id}/cancel`, {
      method: 'PATCH',
    }),

  // Baker Kitchen endpoints (Requires 'baker' or 'admin' role)
  getBatchSheet: (dateString) => {
    const query = dateString ? `?date=${dateString}` : '';
    return apiFetch(`/orders/baker/batch-sheet${query}`);
  },

  updateStatus: (id, status) =>
    apiFetch(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

// -------------------------------------------------------------
// Subscriptions Endpoints
// -------------------------------------------------------------
export const subscriptionsAPI = {
  create: (subscriptionData) =>
    apiFetch('/subscriptions', {
      method: 'POST',
      body: JSON.stringify(subscriptionData),
    }),

  getMySubscriptions: (status) => {
    const query = status && status !== 'all' ? `?status=${status}` : '';
    return apiFetch(`/subscriptions/my${query}`);
  },

  updateStatus: (id, status) =>
    apiFetch(`/subscriptions/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  processMidnightBatch: (payload = {}) =>
    apiFetch('/subscriptions/process-midnight', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

// -------------------------------------------------------------
// Wallet Endpoints
// -------------------------------------------------------------
export const walletAPI = {
  getWallet: () => apiFetch('/wallet'),

  topUp: (amount) =>
    apiFetch('/wallet/topup', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),

  setDevBalance: (balance) =>
    apiFetch('/wallet/dev-balance', {
      method: 'PATCH',
      body: JSON.stringify({ balance }),
    }),
};

// -------------------------------------------------------------
// Admin Portal Endpoints (Requires 'admin' role)
// -------------------------------------------------------------
export const adminAPI = {
  listBakers: () => apiFetch('/admin/bakers'),

  createBaker: (bakerData) =>
    apiFetch('/admin/bakers', {
      method: 'POST',
      body: JSON.stringify(bakerData),
    }),

  getOrdersByDate: (dateString, status = 'all') => {
    const params = new URLSearchParams();
    if (dateString) params.set('date', dateString);
    if (status && status !== 'all') params.set('status', status);
    const query = params.toString();
    return apiFetch(`/admin/orders${query ? `?${query}` : ''}`);
  },

  getCustomerDashboard: () => apiFetch('/admin/customer-dashboard'),
};
