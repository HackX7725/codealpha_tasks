import { api } from './api.js';
import { addToCart } from './cart.js';
import {
  mountChrome,
  productCard,
  skeletonCard,
  toast,
  escapeHtml,
} from './ui.js';

mountChrome();

const grid = document.getElementById('product-grid');
const emptyState = document.getElementById('empty-state');
const resultCount = document.getElementById('result-count');
const searchInput = document.getElementById('search');
const sortSelect = document.getElementById('sort');
const chipsEl = document.getElementById('category-chips');
const clearButton = document.getElementById('clear-filters');

const params = new URLSearchParams(window.location.search);
const ALLOWED_SORTS = new Set(['featured', 'price-asc', 'price-desc', 'rating', 'name']);
const state = {
  search: params.get('search') || '',
  category: params.get('category') || '',
  sort: ALLOWED_SORTS.has(params.get('sort')) ? params.get('sort') : 'featured',
  categories: [],
  totalCount: 0,
};

let requestToken = 0;
let searchTimer = 0;

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

function renderChips() {
  const allActive = !state.category;
  const all = `
    <button class="chip${allActive ? ' is-active' : ''}" type="button" data-category="" aria-pressed="${allActive}">
      All <span class="chip-count">${state.totalCount}</span>
    </button>`;

  const categories = state.categories
    .map((category) => {
      const active = state.category.toLowerCase() === category.name.toLowerCase();
      return `
        <button class="chip${active ? ' is-active' : ''}" type="button" data-category="${escapeHtml(category.name)}" aria-pressed="${active}">
          ${escapeHtml(category.name)} <span class="chip-count">${category.count}</span>
        </button>`;
    })
    .join('');

  chipsEl.innerHTML = all + categories;
}

function updateResultCount(count) {
  const label = count === 1 ? '1 product' : `${count} products`;
  const suffix =
    state.category && state.totalCount
      ? ` in <strong>${escapeHtml(state.category)}</strong>`
      : '';
  resultCount.innerHTML = `<strong>${label}</strong>${suffix}`;
}

function syncUrl() {
  const query = new URLSearchParams();
  if (state.search) query.set('search', state.search);
  if (state.category) query.set('category', state.category);
  if (state.sort !== 'featured') query.set('sort', state.sort);
  const suffix = query.toString() ? `?${query.toString()}` : '';
  window.history.replaceState(null, '', `/index.html${suffix}`);
}

function showLoading() {
  grid.setAttribute('aria-busy', 'true');
  grid.innerHTML = Array.from({ length: 8 }, skeletonCard).join('');
  emptyState.hidden = true;
}

function showLoadError(message) {
  grid.innerHTML = `
    <div class="empty-state" style="grid-column: 1 / -1">
      <span class="empty-icon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" />
        </svg>
      </span>
      <h3>We couldn't load the collection</h3>
      <p>${escapeHtml(message)}</p>
      <button class="btn btn-secondary btn-sm" type="button" id="retry-load">Try again</button>
    </div>`;
  resultCount.textContent = '';
  grid.setAttribute('aria-busy', 'false');
}

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

async function loadCategories() {
  try {
    const data = await api('/api/categories');
    state.categories = data.categories;
    state.totalCount = data.categories.reduce((total, category) => total + category.count, 0);

    const match = state.categories.find(
      (category) => category.name.toLowerCase() === state.category.toLowerCase()
    );
    state.category = match ? match.name : '';

    renderChips();
  } catch {
    state.categories = [];
    state.totalCount = 0;
    state.category = '';
    renderChips();
  }
}

async function loadProducts() {
  const token = ++requestToken;
  grid.setAttribute('aria-busy', 'true');

  const query = new URLSearchParams();
  if (state.search) query.set('search', state.search);
  if (state.category) query.set('category', state.category);
  if (state.sort) query.set('sort', state.sort);

  try {
    const data = await api(`/api/products?${query.toString()}`);
    if (token !== requestToken) return;

    grid.innerHTML = data.products.map(productCard).join('');
    emptyState.hidden = data.count !== 0;
    updateResultCount(data.count);
    syncUrl();
  } catch (error) {
    if (token !== requestToken) return;
    showLoadError(error.message);
    toast(error.message, { type: 'error' });
  } finally {
    if (token === requestToken) grid.setAttribute('aria-busy', 'false');
  }
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

chipsEl.addEventListener('click', (event) => {
  const chip = event.target.closest('[data-category]');
  if (!chip) return;
  state.category = chip.dataset.category || '';
  renderChips();
  loadProducts();
});

searchInput.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    state.search = searchInput.value.trim();
    loadProducts();
  }, 220);
});

sortSelect.addEventListener('change', () => {
  state.sort = sortSelect.value;
  loadProducts();
});

clearButton.addEventListener('click', () => {
  state.search = '';
  state.category = '';
  state.sort = 'featured';
  searchInput.value = '';
  sortSelect.value = 'featured';
  renderChips();
  loadProducts();
});

grid.addEventListener('click', (event) => {
  const addButton = event.target.closest('[data-add]');
  if (addButton && !addButton.disabled) {
    event.preventDefault();
    addToCart(addButton.dataset.add, 1);
    toast(`${addButton.dataset.addName} added to your cart`, {
      href: '/cart.html',
      actionLabel: 'View cart',
    });
    return;
  }

  if (event.target.closest('#retry-load')) {
    showLoading();
    loadProducts();
  }
});

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

(async function init() {
  searchInput.value = state.search;
  sortSelect.value = state.sort;
  showLoading();
  await loadCategories();
  await loadProducts();
})();
