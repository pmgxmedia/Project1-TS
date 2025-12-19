// Simple frontend API layer for TradeStack
import { supabase, isSupabaseConfigured } from '../services/supabaseClient'

const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;

async function request(path, options = {}) {
  let authHeader = {}
  try {
    if (isSupabaseConfigured && isSupabaseConfigured()) {
      const { data } = await supabase.auth.getSession()
      const token = data?.session?.access_token
      if (token) authHeader = { Authorization: `Bearer ${token}` }
    }
  } catch {}

  const url = `${API_BASE}${path}`
  console.log(`🌐 Request ${options.method || 'GET'} ${url}`)
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...authHeader, ...(options.headers || {}) },
    ...options
  });
  console.log(`📡 Response ${res.status} ${res.statusText}`)
  if (!res.ok) {
    let detail;
    try { detail = await res.json(); } catch { detail = { error: res.statusText }; }
    console.error('❌ Request failed:', detail)
    throw new Error(detail.error || `Request failed: ${res.status}`);
  }
  const responseData = await res.json()
  console.log('📦 Response data:', responseData)
  return responseData;
}

// Auth
export async function loginStore(credentials) {
  console.log('🔐 api.js loginStore called');
  const data = await request('/auth/login', { 
    method: 'POST', 
    body: JSON.stringify(credentials) 
  });
  console.log('✅ loginStore response:', data);
  return data;
}

// Stores
export async function fetchStores() {
  const data = await request('/stores');
  return data.stores || [];
}

export async function createStore(store) {
  console.log('🔧 api.js createStore called with:', store)
  console.log('🌐 Sending POST to /stores')
  const data = await request('/stores', { method: 'POST', body: JSON.stringify(store) });
  console.log('✅ createStore response:', data)
  return data.store;
}

export async function updateStore(id, updates) {
  const data = await request(`/stores/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });
  return data.store;
}

export async function deleteStore(id) {
  await request(`/stores/${id}`, { method: 'DELETE' });
  return true;
}

// Products
export async function fetchProducts(storeId) {
  const query = storeId ? `?store_id=${storeId}` : '';
  const data = await request(`/products${query}`);
  return data.products || [];
}

export async function createProduct(product) {
  const data = await request('/products', { method: 'POST', body: JSON.stringify(product) });
  return data.product;
}

export async function updateProduct(id, updates) {
  const data = await request(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });
  return data.product;
}

export async function deleteProduct(id) {
  await request(`/products/${id}`, { method: 'DELETE' });
  return true;
}

// Orders
export async function fetchOrders(storeId) {
  const query = storeId ? `?store_id=${storeId}` : '';
  const data = await request(`/orders${query}`);
  return data.orders || [];
}

// Invitations
export async function fetchInvitations() {
  const data = await request('/invitations');
  return data.invitations || [];
}

export async function createInvitation(payload) {
  const data = await request('/invitations', { method: 'POST', body: JSON.stringify(payload) });
  return data.invitation;
}

export async function deleteInvitation(id) {
  await request(`/invitations/${id}`, { method: 'DELETE' });
  return true;
}

export async function validateInvitation(token) {
  const data = await request(`/invitations/validate/${token}`);
  return data;
}

export async function acceptInvitation(token, store) {
  const data = await request('/invitations/accept', { method: 'POST', body: JSON.stringify({ token, store }) });
  return data;
}

// Customers
export async function fetchCustomers(storeId) {
  const query = storeId ? `?store_id=${storeId}` : '';
  const data = await request(`/customers${query}`);
  return data.customers || [];
}

export async function createCustomer(customer) {
  const data = await request('/customers', { method: 'POST', body: JSON.stringify(customer) });
  return data.customer;
}

export async function updateCustomer(id, updates) {
  const data = await request(`/customers/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });
  return data.customer;
}

// Utility to safely attempt backend, falling back
export async function safeFetch(fn, fallback = []) {
  try { return await fn(); } catch (e) { console.warn('API fallback:', e.message); return fallback; }
}
