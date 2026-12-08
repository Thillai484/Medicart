import { supabase } from './auth';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

/** Get auth headers from current Supabase session */
async function getAuthHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) return {};
  return { Authorization: `Bearer ${session.access_token}` };
}

/**
 * Generic fetch wrapper
 * BUG FIX: auth headers are merged correctly so callers can't accidentally
 * overwrite the Authorization header via options.headers
 */
async function apiFetch(path, { headers: extraHeaders = {}, ...options } = {}) {
  const authHeaders = await getAuthHeaders();

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,       // token always present
      ...extraHeaders,      // allow extra headers without clobbering auth
    },
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `API error ${res.status}`);
  }

  return data;
}

// ── Medicine APIs ────────────────────────────────────────────
export async function fetchMedicines({ category, search, sortBy, inStockOnly } = {}) {
  const p = new URLSearchParams();
  if (category && category !== 'all') p.append('category', category);
  if (search)      p.append('search', search);
  if (sortBy)      p.append('sortBy', sortBy);
  if (inStockOnly) p.append('inStockOnly', 'true');
  return apiFetch(`/api/medicines${p.toString() ? `?${p}` : ''}`);
}

export function fetchMedicineById(id)      { return apiFetch(`/api/medicines/${id}`); }
export function fetchRecentMedicines(n=6)  { return apiFetch(`/api/medicines/recent?limit=${n}`); }
export function fetchMedicineCount()       { return apiFetch('/api/medicines/count'); }

// ── Cart APIs ────────────────────────────────────────────────
export function calculateBilling(items) {
  return apiFetch('/api/cart/calculate', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}

export function fetchCart() { return apiFetch('/api/cart'); }

export function addToCart(medicineId, quantity = 1) {
  return apiFetch('/api/cart/items', {
    method: 'POST',
    body: JSON.stringify({ medicineId: Number(medicineId), quantity: Number(quantity) }),
  });
}

export function updateCartItem(itemId, quantity) {
  return apiFetch(`/api/cart/items/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify({ quantity: Number(quantity) }),
  });
}

export function removeFromCart(itemId) {
  return apiFetch(`/api/cart/items/${itemId}`, { method: 'DELETE' });
}

export function clearCart() { return apiFetch('/api/cart', { method: 'DELETE' }); }

// ── Checkout / Order APIs ────────────────────────────────────
export function createOrder(cartItems) {
  return apiFetch('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ items: cartItems }),
  });
}

export function createPaymentSession(orderId) {
  return apiFetch('/api/orders/payment-session', {
    method: 'POST',
    body: JSON.stringify({ orderId }),
  });
}

export function verifyPayment(sessionId, action) {
  return apiFetch('/api/orders/verify-payment', {
    method: 'POST',
    body: JSON.stringify({ sessionId, action }),
  });
}

export function getOrderById(orderId) { return apiFetch(`/api/orders/${orderId}`); }

/** List current user's orders. status = 'all' | 'paid' | 'awaiting_payment' | 'failed' | 'cancelled' */
export function fetchOrders(status = 'all') {
  const q = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
  return apiFetch(`/api/orders${q}`);
}
