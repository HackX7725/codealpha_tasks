import { api } from './api.js';
import { cartCount, getCart } from './cart.js';

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

const ICON_PATHS = {
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  cart: '<circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M3 3h2l2.4 12.3a2 2 0 0 0 2 1.7h7.7a2 2 0 0 0 2-1.6L21 7H6"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  refresh: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  headset: '<path d="M3 11h3a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-7a9 9 0 0 1 18 0v7a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h3"/><path d="M21 16v2a4 4 0 0 1-4 4h-5"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  card: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
  package: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
};

export function icon(name, size = 18, strokeWidth = 2) {
  const path = ICON_PATHS[name] || ICON_PATHS.sparkles;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Formatting helpers                                                  */
/* ------------------------------------------------------------------ */

export function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#39;';
      default:
        return character;
    }
  });
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
});

export function money(value) {
  const number = Number(value);
  return currency.format(Number.isFinite(number) ? number : 0);
}

export function starsMarkup(rating, size = 13) {
  const filled = Math.round(Number(rating) || 0);
  return Array.from({ length: 5 }, (_, index) => {
    const opacity = index < filled ? 1 : 0.22;
    return `<span class="star" style="opacity:${opacity};font-size:${size}px" aria-hidden="true">★</span>`;
  }).join('');
}

export function stockInfo(stock) {
  const count = Math.max(0, Number(stock) || 0);
  if (count <= 0) return { label: 'Sold out', className: 'out-stock' };
  if (count <= 10) return { label: `Only ${count} left`, className: 'low-stock' };
  return { label: `In stock · ${count} available`, className: 'in-stock' };
}

export function productCard(product) {
  const href = `/product.html?id=${encodeURIComponent(product.id)}`;
  return `
    <article class="product-card">
      <div class="product-media">
        <a class="product-media-link" href="${href}" aria-label="View ${escapeHtml(product.name)}">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" width="640" height="640" loading="lazy">
        </a>
        ${product.badge ? `<span class="badge">${escapeHtml(product.badge)}</span>` : ''}
        <button class="quick-add" type="button" data-add="${escapeHtml(product.id)}" data-add-name="${escapeHtml(product.name)}" ${product.stock <= 0 ? 'disabled' : ''}>
          ${product.stock <= 0 ? 'Sold out' : 'Add to cart'}
        </button>
      </div>
      <div class="product-body">
        <span class="product-cat">${escapeHtml(product.category)}</span>
        <h3 class="product-name"><a href="${href}">${escapeHtml(product.name)}</a></h3>
        <p class="product-tagline">${escapeHtml(product.tagline)}</p>
        <div class="product-meta">
          <span class="price">${money(product.price)}</span>
          <span class="rating"><span class="star" aria-hidden="true">★</span>${Number(product.rating).toFixed(1)}
            <span class="reviews">(${Number(product.reviews)})</span>
          </span>
        </div>
      </div>
    </article>
  `;
}

export function skeletonCard() {
  return `
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton skeleton-media"></div>
      <div class="skeleton skeleton-line w-40"></div>
      <div class="skeleton skeleton-line w-70"></div>
      <div class="skeleton skeleton-line w-40"></div>
    </div>
  `;
}

export function errorState({ title = 'Something went wrong', message = '', code = '' } = {}) {
  return `
    <div class="error-state">
      ${code ? `<span class="error-code">${escapeHtml(code)}</span>` : ''}
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(message)}</p>
      <a class="btn btn-primary" href="/index.html">Back to the shop</a>
    </div>
  `;
}

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

export function toast(message, options = {}) {
  const region = document.getElementById('toast-region');
  if (!region) return;

  const element = document.createElement('div');
  element.className = `toast${options.type === 'error' ? ' toast--error' : ''}`;
  element.setAttribute('role', 'status');
  const action =
    options.href && options.actionLabel
      ? ` <a href="${escapeHtml(options.href)}">${escapeHtml(options.actionLabel)}</a>`
      : '';
  element.innerHTML = `${icon(options.type === 'error' ? 'alert' : 'check', 18)}<span>${escapeHtml(message)}${action}</span>`;
  region.appendChild(element);

  const duration = Number(options.duration) || 3400;
  window.setTimeout(() => {
    element.classList.add('is-leaving');
    window.setTimeout(() => element.remove(), 240);
  }, duration);
}

/* ------------------------------------------------------------------ */
/* Header + footer                                                     */
/* ------------------------------------------------------------------ */

const NAV_ITEMS = [
  { label: 'Shop all', href: '/index.html', category: '' },
  { label: 'Audio', href: '/index.html?category=Audio', category: 'Audio' },
  { label: 'Wearables', href: '/index.html?category=Wearables', category: 'Wearables' },
  { label: 'Home', href: '/index.html?category=Home', category: 'Home' },
  { label: 'Accessories', href: '/index.html?category=Accessories', category: 'Accessories' },
];

function buildHeader() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const isCatalogPage = path === '/' || path.endsWith('/index.html');
  const activeCategory = new URLSearchParams(window.location.search).get('category') || '';
  const activeKey = isCatalogPage ? activeCategory : '__none__';

  const nav = NAV_ITEMS.map((item) => {
    const isActive = isCatalogPage && item.category === activeKey;
    return `<a class="nav-link${isActive ? ' is-active' : ''}" href="${item.href}">${item.label}</a>`;
  }).join('');

  return `
    <div class="announcement">
      Free carbon-neutral shipping on orders over <strong>$75</strong><span>·</span>30-day returns
    </div>
    <header class="site-header">
      <div class="container header-inner">
        <a class="brand" href="/index.html" aria-label="Nova home">
          <span class="brand-mark" aria-hidden="true">${icon('cart', 20, 2.2)}</span>
          <span>Nova</span>
        </a>
        <nav class="main-nav" id="main-nav" aria-label="Main navigation">${nav}</nav>
        <div class="header-actions">
          <button class="menu-toggle" id="menu-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="main-nav">
            ${icon('menu', 20)}
          </button>
          <a class="account-link" id="account-link" href="/login.html" aria-label="Sign in">
            ${icon('user', 18)}
            <span class="account-label">Sign in</span>
          </a>
          <a class="cart-link" href="/cart.html" id="cart-link" aria-label="Shopping cart">
            ${icon('bag', 18)}
            <span class="cart-label">Cart</span>
            <span class="cart-count" id="cart-count" hidden>0</span>
          </a>
        </div>
      </div>
    </header>
  `;
}

function buildFooter() {
  const year = new Date().getFullYear();
  return `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-top">
          <div class="footer-brand">
            <a class="brand" href="/index.html" aria-label="Nova home">
              <span class="brand-mark" aria-hidden="true">${icon('cart', 20, 2.2)}</span>
              <span>Nova</span>
            </a>
            <p>Considered essentials for sound, movement, and home. Designed to be used every day, not saved for later.</p>
          </div>
          <div class="footer-col">
            <h3>Shop</h3>
            <ul class="footer-links">
              <li><a href="/index.html?category=Audio">Audio</a></li>
              <li><a href="/index.html?category=Wearables">Wearables</a></li>
              <li><a href="/index.html?category=Home">Home</a></li>
              <li><a href="/index.html?category=Accessories">Accessories</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h3>Support</h3>
            <ul class="footer-links">
              <li><a href="/cart.html">View cart</a></li>
              <li><a href="/index.html#catalog">Shipping &amp; returns</a></li>
              <li><a href="mailto:hello@nova.example">hello@nova.example</a></li>
            </ul>
          </div>
          <div class="footer-news">
            <h3>Join the list</h3>
            <p>New pieces and occasional notes. No noise.</p>
            <form class="newsletter" id="newsletter-form" novalidate>
              <label class="sr-only" for="newsletter-email">Email address</label>
              <input id="newsletter-email" name="email" type="email" placeholder="you@example.com" autocomplete="email" required>
              <button type="submit">Subscribe</button>
            </form>
            <p class="footer-note">Demo store — no emails are actually sent.</p>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${year} Nova Studio. A demo storefront.</span>
          <span>Built with Express &amp; vanilla JavaScript</span>
          <div class="payments" aria-label="Accepted payment methods">
            <span>VISA</span><span>MC</span><span>AMEX</span><span>PAYPAL</span>
          </div>
        </div>
      </div>
    </footer>
  `;
}

async function refreshAccount() {
  const link = document.getElementById('account-link');
  if (!link) return;

  try {
    const data = await api('/api/auth/me');
    if (!data.user) return;
    const firstName = String(data.user.name).split(/\s+/)[0];
    link.href = '/account.html';
    link.classList.add('is-signed-in');
    link.setAttribute('aria-label', `Account for ${data.user.name}`);
    link.innerHTML = `${icon('user', 18)}<span class="account-label">${escapeHtml(firstName)}</span>`;
  } catch {
    /* Leave the default sign-in link if the request fails. */
  }
}

function updateCartBadge() {
  const count = cartCount(getCart());
  const badge = document.getElementById('cart-count');
  const link = document.getElementById('cart-link');
  if (badge) {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }
  if (link) {
    link.setAttribute('aria-label', count === 0 ? 'Shopping cart, empty' : `Shopping cart, ${count} item${count === 1 ? '' : 's'}`);
  }
}

let chromeMounted = false;

export function mountChrome() {
  if (chromeMounted) return;
  chromeMounted = true;

  const headerSlot = document.getElementById('app-header');
  if (headerSlot) headerSlot.innerHTML = buildHeader();

  const footerSlot = document.getElementById('app-footer');
  if (footerSlot) footerSlot.innerHTML = buildFooter();

  /* Mobile navigation */
  const nav = document.getElementById('main-nav');
  const toggle = document.getElementById('menu-toggle');
  if (nav && toggle) {
    const closeMenu = () => {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
      toggle.innerHTML = icon('menu', 20);
    };
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      toggle.innerHTML = icon(open ? 'close' : 'menu', 20);
    });
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeMenu();
    });
    document.addEventListener('click', (event) => {
      if (!nav.classList.contains('is-open')) return;
      if (!nav.contains(event.target) && !toggle.contains(event.target)) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });
  }

  /* Newsletter (demo) */
  const newsletter = document.getElementById('newsletter-form');
  if (newsletter) {
    const input = document.getElementById('newsletter-email');
    newsletter.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = (input && input.value ? input.value : '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        toast('Enter a valid email address to subscribe.', { type: 'error' });
        if (input) input.focus();
        return;
      }
      toast('You are on the list — welcome to Nova.');
      newsletter.reset();
    });
  }

  updateCartBadge();
  refreshAccount();
  window.addEventListener('cart:change', updateCartBadge);
  window.addEventListener('storage', (event) => {
    if (event.key === 'nova.cart.v1') updateCartBadge();
  });
}
