import { api } from './api.js';
import { mountChrome, money, icon, escapeHtml } from './ui.js';

mountChrome();

const accountCard = document.getElementById('account-card');
const ordersRoot = document.getElementById('orders-root');

let currentUser = null;

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function renderProfile() {
  const initials = String(currentUser.name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  const memberSince = formatDate(currentUser.createdAt);

  accountCard.innerHTML = `
    <div class="avatar" aria-hidden="true">${escapeHtml(initials || 'N')}</div>
    <h2>${escapeHtml(currentUser.name)}</h2>
    <p class="account-email">${escapeHtml(currentUser.email)}</p>
    <p class="member-since">Member since ${escapeHtml(memberSince)}</p>
    <div class="account-actions">
      <a class="btn btn-secondary btn-block" href="/index.html">Continue shopping</a>
      <button class="btn btn-ghost btn-block" type="button" id="signout">Sign out</button>
    </div>
  `;

  const signout = document.getElementById('signout');
  if (signout) {
    signout.addEventListener('click', async () => {
      signout.disabled = true;
      signout.textContent = 'Signing out…';
      try {
        await api('/api/auth/logout', { method: 'POST' });
      } catch {
        /* Even if the request fails, send the user home. */
      }
      try {
        sessionStorage.removeItem('nova.lastOrder');
      } catch {
        /* Ignore storage failures. */
      }
      window.location.assign('/index.html');
    });
  }
}

function orderCard(order) {
  const count = order.items.reduce((total, item) => total + item.qty, 0);
  const thumbs = order.items
    .slice(0, 4)
    .map(
      (item) =>
        `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" width="104" height="104" loading="lazy" />`
    )
    .join('');

  return `
    <article class="order-card">
      <div class="order-card-head">
        <div>
          <span class="order-ref">${escapeHtml(order.id)}</span>
          <span class="order-date">${escapeHtml(formatDate(order.createdAt))}</span>
        </div>
        <span class="status-pill">${escapeHtml(order.status)}</span>
      </div>
      <div class="order-card-body">
        <div class="order-thumbs">${thumbs}</div>
        <div class="order-meta">
          <strong>${money(order.totals.total)}</strong>
          ${count} item${count === 1 ? '' : 's'}
        </div>
        <a class="btn btn-secondary btn-sm" href="/confirmation.html?order=${encodeURIComponent(order.id)}">View order</a>
      </div>
    </article>
  `;
}

function renderOrders(orders) {
  if (!orders.length) {
    ordersRoot.innerHTML = `
      <div class="empty-state orders-empty">
        <span class="empty-icon">${icon('package', 24)}</span>
        <h3>No orders yet</h3>
        <p>When you place an order it will appear here with its receipt and delivery details.</p>
        <a class="btn btn-primary" href="/index.html">Browse the collection</a>
      </div>
    `;
    return;
  }

  ordersRoot.innerHTML = orders.map(orderCard).join('');
}

async function loadOrders() {
  try {
    const data = await api('/api/orders');
    renderOrders(data.orders || []);
  } catch (error) {
    if (error.status === 401) {
      window.location.replace('/login.html?next=%2Faccount.html');
      return;
    }
    ordersRoot.innerHTML = `
      <div class="empty-state orders-empty">
        <span class="empty-icon">${icon('alert', 24)}</span>
        <h3>We couldn't load your orders</h3>
        <p>${escapeHtml(error.message)}</p>
        <button class="btn btn-secondary btn-sm" type="button" id="retry-orders">Try again</button>
      </div>
    `;
    const retry = document.getElementById('retry-orders');
    if (retry) retry.addEventListener('click', loadOrders);
  }
}

(async function init() {
  try {
    const data = await api('/api/auth/me');
    if (!data.user) {
      window.location.replace('/login.html?next=%2Faccount.html');
      return;
    }
    currentUser = data.user;
  } catch {
    window.location.replace('/login.html?next=%2Faccount.html');
    return;
  }

  renderProfile();
  await loadOrders();
})();
