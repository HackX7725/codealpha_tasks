/**
 * Cart state, persisted to localStorage.
 * Items are stored as { id, qty } — prices always come from the server.
 */
const STORAGE_KEY = 'nova.cart.v1';
const MAX_QTY = 99;

function sanitize(raw) {
  if (!Array.isArray(raw)) return [];
  const merged = new Map();
  for (const item of raw) {
    if (!item || typeof item.id !== 'string' || !item.id) continue;
    const qty = Math.floor(Number(item.qty));
    if (!Number.isFinite(qty) || qty < 1) continue;
    merged.set(item.id, Math.min(MAX_QTY, (merged.get(item.id) || 0) + qty));
  }
  return [...merged.entries()].map(([id, qty]) => ({ id, qty }));
}

function persist(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* Storage can be unavailable (private mode). The cart still works for this page. */
  }
  window.dispatchEvent(new CustomEvent('cart:change', { detail: { items } }));
}

export function getCart() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
  } catch {
    return [];
  }
}

export function cartCount(items = getCart()) {
  return items.reduce((total, item) => total + item.qty, 0);
}

export function addToCart(id, qty = 1) {
  if (!id) return getCart();
  const amount = Math.max(1, Math.floor(Number(qty)) || 1);
  const items = getCart();
  const existing = items.find((item) => item.id === id);
  if (existing) {
    existing.qty = Math.min(MAX_QTY, existing.qty + amount);
  } else {
    items.push({ id, qty: Math.min(MAX_QTY, amount) });
  }
  persist(items);
  return items;
}

export function setQty(id, qty) {
  const next = Math.floor(Number(qty));
  let items = getCart();
  if (!Number.isFinite(next) || next < 1) {
    items = items.filter((item) => item.id !== id);
  } else {
    const item = items.find((entry) => entry.id === id);
    if (!item) return items;
    item.qty = Math.min(MAX_QTY, next);
  }
  persist(items);
  return items;
}

export function removeFromCart(id) {
  const items = getCart().filter((item) => item.id !== id);
  persist(items);
  return items;
}

export function clearCart() {
  persist([]);
}

export function isInCart(id) {
  return getCart().some((item) => item.id === id);
}
