import { api } from './api.js';
import { addToCart } from './cart.js';
import {
  mountChrome,
  money,
  starsMarkup,
  stockInfo,
  icon,
  toast,
  productCard,
  errorState,
  escapeHtml,
} from './ui.js';

mountChrome();

const root = document.getElementById('product-root');
const productId = new URLSearchParams(window.location.search).get('id');

let product = null;
let qty = 1;

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

function renderProduct() {
  const stock = stockInfo(product.stock);
  const soldOut = product.stock <= 0;
  const maxQty = Math.max(1, product.stock);
  const totalForQty = money(product.price * qty);

  document.title = `${product.name} — Nova`;

  root.innerHTML = `
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="/index.html">Shop</a>
      <span class="sep" aria-hidden="true">/</span>
      <a href="/index.html?category=${encodeURIComponent(product.category)}">${escapeHtml(product.category)}</a>
      <span class="sep" aria-hidden="true">/</span>
      <span class="current" aria-current="page">${escapeHtml(product.name)}</span>
    </nav>

    <div class="product-detail">
      <div class="detail-media">
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" width="800" height="800" />
        <div class="media-note">
          <span>Free shipping over <strong>$75</strong></span>
          <span>30-day returns</span>
        </div>
      </div>

      <div class="detail-info">
        <span class="eyebrow">${escapeHtml(product.category)}</span>
        <h1>${escapeHtml(product.name)}</h1>
        <p class="detail-tagline">${escapeHtml(product.tagline)}</p>

        <div class="detail-rating">
          <span class="stars" aria-hidden="true">${starsMarkup(product.rating, 14)}</span>
          <strong>${Number(product.rating).toFixed(1)}</strong>
          <span aria-hidden="true">·</span>
          <span>${Number(product.reviews)} reviews</span>
        </div>

        <div class="detail-price">
          <span class="price">${money(product.price)}</span>
          <span class="stock ${stock.className}">${escapeHtml(stock.label)}</span>
          <span class="price-note">Tax calculated at checkout</span>
        </div>

        <p class="detail-desc">${escapeHtml(product.description)}</p>

        <ul class="feature-list">
          ${product.features
            .map(
              (feature) =>
                `<li>${icon('check', 16, 2.4)}<span>${escapeHtml(feature)}</span></li>`
            )
            .join('')}
        </ul>

        <div class="buy-row">
          <div class="qty" role="group" aria-label="Quantity">
            <button type="button" data-qty-step="-1" aria-label="Decrease quantity" ${soldOut || qty <= 1 ? 'disabled' : ''}>−</button>
            <input
              id="qty-input"
              type="number"
              inputmode="numeric"
              min="1"
              max="${maxQty}"
              value="${qty}"
              aria-label="Quantity"
              ${soldOut ? 'disabled' : ''}
            />
            <button type="button" data-qty-step="1" aria-label="Increase quantity" ${soldOut || qty >= product.stock ? 'disabled' : ''}>+</button>
          </div>
          <button class="btn btn-primary btn-lg" type="button" id="add-to-cart" ${soldOut ? 'disabled' : ''}>
            ${soldOut ? 'Sold out' : `Add to cart · ${totalForQty}`}
          </button>
          <button class="btn btn-secondary btn-lg" type="button" id="buy-now" ${soldOut ? 'disabled' : ''}>Buy now</button>
        </div>

        <div class="assurances">
          <div class="assurance">${icon('truck', 18)}<span><strong>Free delivery</strong>On orders over $75</span></div>
          <div class="assurance">${icon('refresh', 18)}<span><strong>30-day returns</strong>No questions, no fuss</span></div>
          <div class="assurance">${icon('shield', 18)}<span><strong>2-year warranty</strong>Covered from day one</span></div>
        </div>
      </div>
    </div>

    <section class="related" id="related" aria-labelledby="related-title" hidden>
      <div class="section-head">
        <div>
          <span class="eyebrow">Keep looking</span>
          <h2 id="related-title">You might also like</h2>
        </div>
        <a class="btn btn-secondary btn-sm" href="/index.html?category=${encodeURIComponent(product.category)}">View all ${escapeHtml(product.category)}</a>
      </div>
      <div class="product-grid" id="related-grid"></div>
    </section>
  `;
}

async function loadRelated() {
  try {
    const data = await api(
      `/api/products?category=${encodeURIComponent(product.category)}&sort=rating`
    );
    const related = data.products.filter((item) => item.id !== product.id).slice(0, 4);
    if (!related.length) return;

    const section = document.getElementById('related');
    const grid = document.getElementById('related-grid');
    if (!section || !grid) return;
    grid.innerHTML = related.map(productCard).join('');
    section.hidden = false;
  } catch {
    /* Related products are a bonus; silently skip if unavailable. */
  }
}

/* ------------------------------------------------------------------ */
/* Quantity controls                                                   */
/* ------------------------------------------------------------------ */

function setQty(next) {
  if (!product) return;
  qty = Math.max(1, Math.min(Math.floor(Number(next)) || 1, Math.max(1, product.stock)));

  const input = document.getElementById('qty-input');
  const decrease = root.querySelector('[data-qty-step="-1"]');
  const increase = root.querySelector('[data-qty-step="1"]');
  const addButton = document.getElementById('add-to-cart');

  if (input) input.value = qty;
  if (decrease) decrease.disabled = qty <= 1 || product.stock <= 0;
  if (increase) increase.disabled = qty >= product.stock || product.stock <= 0;
  if (addButton && product.stock > 0) {
    addButton.textContent = `Add to cart · ${money(product.price * qty)}`;
  }
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

root.addEventListener('click', (event) => {
  if (!product) return;

  const step = event.target.closest('[data-qty-step]');
  if (step) {
    setQty(qty + Number(step.dataset.qtyStep));
    return;
  }

  if (event.target.closest('#add-to-cart')) {
    addToCart(product.id, qty);
    toast(`${product.name} added to your cart`, {
      href: '/cart.html',
      actionLabel: 'View cart',
    });
    return;
  }

  if (event.target.closest('#buy-now')) {
    addToCart(product.id, qty);
    window.location.assign('/checkout.html');
    return;
  }

  const quickAdd = event.target.closest('[data-add]');
  if (quickAdd && !quickAdd.disabled) {
    event.preventDefault();
    addToCart(quickAdd.dataset.add, 1);
    toast(`${quickAdd.dataset.addName} added to your cart`, {
      href: '/cart.html',
      actionLabel: 'View cart',
    });
  }
});

root.addEventListener('change', (event) => {
  if (event.target.id === 'qty-input') setQty(event.target.value);
});

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

(async function init() {
  if (!productId) {
    root.innerHTML = errorState({
      code: '404',
      title: 'Product not found',
      message: 'No product was specified. Browse the collection to find something good.',
    });
    return;
  }

  try {
    const data = await api(`/api/products/${encodeURIComponent(productId)}`);
    product = data.product;
    qty = 1;
    renderProduct();
    loadRelated();
  } catch (error) {
    root.innerHTML = errorState({
      code: error.status === 404 ? '404' : 'Oops',
      title: error.status === 404 ? 'Product not found' : 'We could not load this product',
      message:
        error.status === 404
          ? 'This product may have sold out or moved. The rest of the collection is still here.'
          : error.message,
    });
  }
})();
