import { api } from './api.js';
import { cartCount, getCart, removeFromCart, setQty } from './cart.js';
import {
  mountChrome,
  money,
  toast,
  icon,
  escapeHtml,
} from './ui.js';

mountChrome();

const root = document.getElementById('cart-root');
const intro = document.getElementById('cart-intro');

const FREE_SHIPPING_AT = 75;
const FLAT_SHIPPING = 6.99;
const TAX_RATE = 0.08;

const products = new Map();

const round = (value) => Math.round(value * 100) / 100;

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

function cartLineMarkup({ product, qty }) {
  const href = `/product.html?id=${encodeURIComponent(product.id)}`;
  const maxQty = Math.max(1, Math.min(product.stock, 99));

  return `
    <article class="cart-line" data-id="${escapeHtml(product.id)}">
      <a class="cart-thumb" href="${href}" aria-label="View ${escapeHtml(product.name)}">
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" width="216" height="216" />
      </a>
      <div class="cart-line-info">
        <span class="product-cat">${escapeHtml(product.category)}</span>
        <h3><a href="${href}">${escapeHtml(product.name)}</a></h3>
        <p class="cart-line-unit">${money(product.price)} each</p>
        <div class="cart-line-controls">
          <div class="qty qty-sm" role="group" aria-label="Quantity for ${escapeHtml(product.name)}">
            <button type="button" data-action="dec" aria-label="Decrease quantity" ${qty <= 1 ? 'disabled' : ''}>−</button>
            <input type="number" value="${qty}" min="1" max="${maxQty}" data-qty-input aria-label="Quantity" />
            <button type="button" data-action="inc" aria-label="Increase quantity" ${qty >= maxQty ? 'disabled' : ''}>+</button>
          </div>
          <button type="button" class="link-button" data-action="remove">Remove</button>
        </div>
      </div>
      <div class="cart-line-total">
        ${money(round(product.price * qty))}
        <small>${qty} × ${money(product.price)}</small>
      </div>
    </article>
  `;
}

function renderEmpty() {
  intro.textContent = 'Your bag is waiting for something good.';
  root.innerHTML = `
    <div class="empty-state">
      <span class="empty-icon">${icon('bag', 24)}</span>
      <h3>Your cart is empty</h3>
      <p>Once you add a piece, it will show up here — saved on this device until you check out.</p>
      <a class="btn btn-primary" href="/index.html">Start shopping</a>
    </div>
  `;
}

function renderCart() {
  const items = getCart();
  if (!items.length) {
    renderEmpty();
    return;
  }

  const lines = items
    .map((item) => {
      const product = products.get(item.id);
      return product ? { ...item, product } : null;
    })
    .filter(Boolean);

  if (!lines.length) {
    renderEmpty();
    return;
  }

  const count = cartCount(items);
  const subtotal = round(
    lines.reduce((total, line) => total + line.product.price * line.qty, 0)
  );
  const shipping = subtotal >= FREE_SHIPPING_AT ? 0 : FLAT_SHIPPING;
  const tax = round(subtotal * TAX_RATE);
  const total = round(subtotal + shipping + tax);

  const remaining = Math.max(0, round(FREE_SHIPPING_AT - subtotal));
  const progress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_AT) * 100));

  intro.textContent = `${count} item${count === 1 ? '' : 's'} in your bag, ready when you are.`;

  root.innerHTML = `
    <div class="cart-layout">
      <div class="cart-main">
        <div class="cart-list" id="cart-list">
          ${lines.map(cartLineMarkup).join('')}
        </div>
        <div class="continue-row">
          ${icon('arrowLeft', 15)}
          <a href="/index.html">Continue shopping</a>
        </div>
      </div>

      <aside class="summary-card" aria-label="Order summary">
        <div class="ship-progress">
          ${
            remaining > 0
              ? `Add <strong>${money(remaining)}</strong> more for free shipping`
              : `You've unlocked <strong>free shipping</strong>`
          }
          <div class="progress"><span style="width:${progress}%"></span></div>
        </div>

        <h2>Order summary</h2>
        <div class="summary-row">
          <span>Subtotal (${count} item${count === 1 ? '' : 's'})</span>
          <span>${money(subtotal)}</span>
        </div>
        <div class="summary-row${shipping === 0 ? ' is-free' : ''}">
          <span>Shipping</span>
          <span>${shipping === 0 ? 'Free' : money(shipping)}</span>
        </div>
        <div class="summary-row">
          <span>Estimated tax</span>
          <span>${money(tax)}</span>
        </div>
        <div class="summary-total">
          <span>Total</span>
          <span>${money(total)}</span>
        </div>

        <a class="btn btn-primary btn-block" href="/checkout.html">
          Continue to checkout
          ${icon('arrowRight', 16)}
        </a>
        <p class="summary-note">
          ${icon('lock', 12)} Sign in at checkout · demo payment only.
        </p>
      </aside>
    </div>
  `;
}

function showSkeleton() {
  root.innerHTML = `
    <div class="skeleton-page" aria-hidden="true">
      <div style="display: grid; gap: 18px">
        <div class="skeleton skeleton-line w-40"></div>
        <div class="skeleton" style="height: 108px; border-radius: 16px"></div>
        <div class="skeleton" style="height: 108px; border-radius: 16px"></div>
        <div class="skeleton" style="height: 108px; border-radius: 16px"></div>
      </div>
      <div class="skeleton" style="height: 300px; border-radius: 24px"></div>
    </div>
  `;
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

root.addEventListener('click', (event) => {
  const action = event.target.closest('[data-action]');
  const line = event.target.closest('.cart-line');
  if (!action || !line) return;

  const id = line.dataset.id;
  const item = getCart().find((entry) => entry.id === id);
  const product = products.get(id);
  if (!item || !product) return;

  if (action.dataset.action === 'inc') {
    setQty(id, item.qty + 1);
    renderCart();
  } else if (action.dataset.action === 'dec') {
    setQty(id, item.qty - 1);
    renderCart();
  } else if (action.dataset.action === 'remove') {
    removeFromCart(id);
    toast(`${product.name} removed from your cart`);
    renderCart();
  }
});

root.addEventListener('change', (event) => {
  const input = event.target.closest('[data-qty-input]');
  const line = event.target.closest('.cart-line');
  if (!input || !line) return;

  const id = line.dataset.id;
  const product = products.get(id);
  if (!product) return;

  const value = Math.floor(Number(input.value));
  if (!Number.isFinite(value) || value < 1) {
    removeFromCart(id);
    renderCart();
    return;
  }

  const clamped = Math.min(value, Math.max(1, product.stock));
  if (clamped !== value) {
    toast(`Only ${product.stock} of ${product.name} available.`, { type: 'error' });
  }
  setQty(id, clamped);
  renderCart();
});

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

(async function init() {
  const initial = getCart();
  if (!initial.length) {
    renderEmpty();
    return;
  }

  showSkeleton();

  const resolved = await Promise.all(
    initial.map(async (item) => {
      try {
        const data = await api(`/api/products/${encodeURIComponent(item.id)}`);
        return { item, product: data.product };
      } catch {
        return { item, product: null };
      }
    })
  );

  let adjusted = false;

  for (const { item, product } of resolved) {
    if (!product) {
      removeFromCart(item.id);
      adjusted = true;
      continue;
    }
    if (product.stock <= 0) {
      removeFromCart(item.id);
      adjusted = true;
      continue;
    }
    if (item.qty > product.stock) {
      setQty(item.id, product.stock);
      adjusted = true;
    }
    products.set(product.id, product);
  }

  if (adjusted) {
    toast('Some items were updated because availability changed.', { type: 'error' });
  }

  renderCart();
})();
