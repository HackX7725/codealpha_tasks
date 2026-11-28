import { api } from './api.js';
import { mountChrome, money, icon, errorState, escapeHtml } from './ui.js';

mountChrome();

const root = document.getElementById('confirmation-root');
const params = new URLSearchParams(window.location.search);
let orderId = params.get('order');

if (!orderId) {
  try {
    orderId = sessionStorage.getItem('nova.lastOrder');
  } catch {
    orderId = null;
  }
}

function formatDate(iso) {
  const date = new Date(iso);
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function renderOrder(order) {
  const count = order.items.reduce((total, item) => total + item.qty, 0);
  const firstName = (order.customer.name || 'there').split(/\s+/)[0];
  const orderDate = new Date(order.createdAt);
  const deliveryDate = new Date(orderDate.getTime() + 5 * 24 * 60 * 60 * 1000);
  const deliveryLabel = deliveryDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const addressLines = [
    order.shipping.address1,
    order.shipping.address2,
    `${order.shipping.city}, ${order.shipping.state} ${order.shipping.postal}`,
    order.shipping.country,
  ].filter(Boolean);

  document.title = `Order ${order.id} — Nova`;

  root.innerHTML = `
    <div class="confirmation-head">
      <div class="check-mark">${icon('check', 34, 2.5)}</div>
      <span class="eyebrow">Order confirmed</span>
      <h1>Thank you, ${escapeHtml(firstName)}.</h1>
      <p>
        Your order is being prepared and a confirmation is on its way to
        <strong>${escapeHtml(order.customer.email)}</strong>.
      </p>
      <div class="order-pill">
        Order <strong>${escapeHtml(order.id)}</strong>
        <span aria-hidden="true">·</span>
        <span>${formatDate(order.createdAt)}</span>
      </div>
    </div>

    <section class="receipt" aria-label="Order receipt">
      <div class="receipt-head">
        <span><strong>${count} item${count === 1 ? '' : 's'}</strong> · ${escapeHtml(order.payment.brand)} ending ${escapeHtml(order.payment.last4)}</span>
        <span class="status-pill">Confirmed</span>
      </div>

      ${order.items
        .map(
          (item) => `
            <div class="receipt-line">
              <img src="${escapeHtml(item.image)}" alt="" width="124" height="124" />
              <div>
                <p class="rl-name">${escapeHtml(item.name)}</p>
                <p class="rl-meta">Qty ${item.qty} · ${money(item.price)} each</p>
              </div>
              <span class="rl-total">${money(item.lineTotal)}</span>
            </div>`
        )
        .join('')}

      <div class="receipt-totals">
        <div class="receipt-total-row"><span>Subtotal</span><span>${money(order.totals.subtotal)}</span></div>
        <div class="receipt-total-row"><span>Shipping</span><span>${order.totals.shipping === 0 ? 'Free' : money(order.totals.shipping)}</span></div>
        <div class="receipt-total-row"><span>Tax</span><span>${money(order.totals.tax)}</span></div>
        <div class="receipt-total-row grand"><span>Total paid</span><span>${money(order.totals.total)}</span></div>
      </div>

      <div class="receipt-cols">
        <div>
          <h3>Shipping to</h3>
          <p>
            ${escapeHtml(order.customer.name)}<br />
            ${addressLines.map((line) => escapeHtml(line)).join('<br />')}
          </p>
        </div>
        <div>
          <h3>Delivery &amp; payment</h3>
          <p>
            Estimated arrival<br />
            <strong>${escapeHtml(deliveryLabel)}</strong>
          </p>
          <p style="margin-top: 10px">
            ${escapeHtml(order.payment.brand)} ending in ${escapeHtml(order.payment.last4)}
          </p>
        </div>
      </div>
    </section>

    <div class="confirmation-actions">
      <a class="btn btn-primary" href="/index.html">Continue shopping</a>
      <button class="btn btn-secondary" type="button" id="print-receipt">Print receipt</button>
    </div>

    <p class="confirmation-help">
      Need help with this order? <a href="mailto:hello@nova.example">hello@nova.example</a>
    </p>
  `;

  const printButton = document.getElementById('print-receipt');
  if (printButton) printButton.addEventListener('click', () => window.print());
}

function renderError(title, message) {
  root.innerHTML = errorState({ code: '404', title, message });
}

(async function init() {
  if (!orderId) {
    renderError(
      'No order to show',
      'Open the confirmation link from your receipt, or place a new order from the shop.'
    );
    return;
  }

  try {
    const data = await api(`/api/orders/${encodeURIComponent(orderId)}`);
    renderOrder(data.order);
  } catch (error) {
    if (error.status === 401) {
      const target = `/confirmation.html?order=${encodeURIComponent(orderId)}`;
      root.innerHTML = `
        <div class="confirmation-head">
          <div class="check-mark" style="background:var(--accent-soft);border-color:#c7d2fe;color:var(--accent)">
            ${icon('lock', 30, 2)}
          </div>
          <span class="eyebrow">Protected order</span>
          <h1>Sign in to view this order</h1>
          <p>Order ${escapeHtml(orderId)} is linked to your Nova account. Sign in to open the receipt.</p>
          <div class="confirmation-actions" style="margin-top: 22px">
            <a class="btn btn-primary" href="/login.html?next=${encodeURIComponent(target)}">Sign in</a>
            <a class="btn btn-secondary" href="/index.html">Back to the shop</a>
          </div>
        </div>
      `;
      return;
    }

    renderError(
      error.status === 404 ? 'Order not found' : 'We could not load this order',
      error.status === 404
        ? `We could not find an order with the reference “${orderId}”. Check the link and try again.`
        : error.message
    );
  }
})();
