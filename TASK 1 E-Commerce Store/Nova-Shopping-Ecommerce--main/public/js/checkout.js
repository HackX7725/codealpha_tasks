import { api } from './api.js';
import { clearCart, getCart, removeFromCart, setQty } from './cart.js';
import {
  mountChrome,
  money,
  toast,
  icon,
  escapeHtml,
} from './ui.js';

mountChrome();

const form = document.getElementById('checkout-form');
const summaryBody = document.getElementById('checkout-summary-body');
const alertBox = document.getElementById('form-alert');
const submitButton = document.getElementById('place-order');

const FREE_SHIPPING_AT = 75;
const FLAT_SHIPPING = 6.99;
const TAX_RATE = 0.08;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const round = (value) => Math.round(value * 100) / 100;
const field = (name) => form.querySelector(`[name="${name}"]`);
const valueOf = (name) => (field(name) && field(name).value ? field(name).value.trim() : '');

let summary = null;

/* ------------------------------------------------------------------ */
/* Summary                                                             */
/* ------------------------------------------------------------------ */

function calculate(lines) {
  const subtotal = round(
    lines.reduce((total, line) => total + line.product.price * line.qty, 0)
  );
  const shipping = subtotal >= FREE_SHIPPING_AT ? 0 : FLAT_SHIPPING;
  const tax = round(subtotal * TAX_RATE);
  return { lines, subtotal, shipping, tax, total: round(subtotal + shipping + tax) };
}

function renderSummary() {
  const { lines, subtotal, shipping, tax, total } = summary;

  summaryBody.innerHTML = `
    <div class="summary-items">
      ${lines
        .map(
          ({ product, qty }) => `
            <div class="summary-item">
              <img src="${escapeHtml(product.image)}" alt="" width="96" height="96" />
              <div>
                <div class="si-name">${escapeHtml(product.name)}</div>
                <div class="si-qty">Qty ${qty}</div>
              </div>
              <span class="si-price">${money(round(product.price * qty))}</span>
            </div>`
        )
        .join('')}
    </div>
    <div class="summary-row"><span>Subtotal</span><span>${money(subtotal)}</span></div>
    <div class="summary-row${shipping === 0 ? ' is-free' : ''}">
      <span>Shipping</span>
      <span>${shipping === 0 ? 'Free' : money(shipping)}</span>
    </div>
    <div class="summary-row"><span>Tax (8%)</span><span>${money(tax)}</span></div>
    <div class="summary-total"><span>Total</span><span>${money(total)}</span></div>
    <div class="trust-line">${icon('lock', 13)} Secure demo checkout</div>
  `;

  submitButton.textContent = `Place order · ${money(total)}`;
  submitButton.disabled = false;
}

/* ------------------------------------------------------------------ */
/* Form helpers                                                        */
/* ------------------------------------------------------------------ */

function clearErrors() {
  alertBox.hidden = true;
  alertBox.innerHTML = '';
  form.querySelectorAll('.field.is-invalid').forEach((element) => element.classList.remove('is-invalid'));
  form.querySelectorAll('.field-error').forEach((element) => {
    element.textContent = '';
  });
}

function showAlert(message) {
  alertBox.innerHTML = `${icon('alert', 16)}<span>${escapeHtml(message)}</span>`;
  alertBox.hidden = false;
}

function showErrors(errors, message = 'Please review the highlighted fields.') {
  clearErrors();
  const keys = Object.keys(errors);
  let firstField = null;

  for (const key of keys) {
    const target = form.querySelector(`[data-error-for="${key}"]`);
    if (!target) continue;
    target.textContent = errors[key];
    const wrapper = target.closest('.field');
    if (wrapper) wrapper.classList.add('is-invalid');
    if (!firstField) firstField = wrapper;
  }

  showAlert(message);

  if (firstField) {
    const input = firstField.querySelector('input, select');
    if (input) input.focus({ preventScroll: true });
    firstField.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else {
    alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function collect() {
  return {
    customer: {
      name: valueOf('name'),
      email: valueOf('email'),
      phone: valueOf('phone'),
    },
    shipping: {
      address1: valueOf('address1'),
      address2: valueOf('address2'),
      city: valueOf('city'),
      state: valueOf('state'),
      postal: valueOf('postal'),
      country: valueOf('country'),
    },
    payment: {
      cardNumber: valueOf('cardNumber').replace(/\s+/g, ''),
      expiry: valueOf('expiry'),
      cvc: valueOf('cvc'),
    },
  };
}

function validate(values) {
  const errors = {};
  const { customer, shipping, payment } = values;

  if (customer.name.length < 2) errors.name = 'Enter your full name.';
  if (!EMAIL_RE.test(customer.email)) errors.email = 'Enter a valid email address.';
  if (!shipping.address1) errors.address1 = 'Enter your street address.';
  if (!shipping.city) errors.city = 'Enter your city.';
  if (!shipping.state) errors.state = 'Enter your state or region.';
  if (!shipping.postal) errors.postal = 'Enter your postal code.';
  if (!shipping.country) errors.country = 'Select a country.';

  if (!/^\d{15,16}$/.test(payment.cardNumber)) {
    errors.cardNumber = 'Enter a valid 15–16 digit card number.';
  }

  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(payment.expiry)) {
    errors.expiry = 'Use MM/YY format.';
  } else {
    const [month, year] = payment.expiry.split('/').map(Number);
    if (new Date(2000 + year, month, 1) <= new Date()) {
      errors.expiry = 'This card has expired.';
    }
  }

  if (!/^\d{3,4}$/.test(payment.cvc)) {
    errors.cvc = 'Enter the 3–4 digit security code.';
  }

  return errors;
}

function setLoading(loading) {
  submitButton.disabled = loading;
  submitButton.textContent = loading
    ? 'Processing your order…'
    : summary
      ? `Place order · ${money(summary.total)}`
      : 'Place order';
}

/* ------------------------------------------------------------------ */
/* Input formatting                                                    */
/* ------------------------------------------------------------------ */

const cardInput = field('cardNumber');
if (cardInput) {
  cardInput.addEventListener('input', () => {
    const digits = cardInput.value.replace(/\D/g, '').slice(0, 16);
    cardInput.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  });
}

const expiryInput = field('expiry');
if (expiryInput) {
  expiryInput.addEventListener('input', () => {
    const digits = expiryInput.value.replace(/\D/g, '').slice(0, 4);
    expiryInput.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  });
}

const cvcInput = field('cvc');
if (cvcInput) {
  cvcInput.addEventListener('input', () => {
    cvcInput.value = cvcInput.value.replace(/\D/g, '').slice(0, 4);
  });
}

form.addEventListener('input', (event) => {
  const wrapper = event.target.closest('.field');
  if (!wrapper) return;
  wrapper.classList.remove('is-invalid');
  const error = wrapper.querySelector('.field-error');
  if (error) error.textContent = '';
  alertBox.hidden = true;
});

/* ------------------------------------------------------------------ */
/* Submit                                                              */
/* ------------------------------------------------------------------ */

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const values = collect();
  const errors = validate(values);
  if (Object.keys(errors).length) {
    showErrors(errors);
    return;
  }

  const cart = getCart();
  if (!cart.length) {
    window.location.replace('/cart.html');
    return;
  }

  clearErrors();
  setLoading(true);

  try {
    const data = await api('/api/orders', {
      method: 'POST',
      body: JSON.stringify({ items: cart, ...values }),
    });

    clearCart();
    try {
      sessionStorage.setItem('nova.lastOrder', data.order.id);
    } catch {
      /* Ignore storage failures; the URL still carries the order id. */
    }
    window.location.assign(`/confirmation.html?order=${encodeURIComponent(data.order.id)}`);
  } catch (error) {
    if (error.status === 401) {
      window.location.assign(`/login.html?next=${encodeURIComponent('/checkout.html')}`);
      return;
    }

    const details = error.details || {};
    const fieldErrors = {};
    for (const key of ['name', 'email', 'address1', 'city', 'state', 'postal', 'country', 'cardNumber', 'expiry', 'cvc']) {
      if (details[key]) fieldErrors[key] = details[key];
    }

    if (Object.keys(fieldErrors).length) {
      showErrors(fieldErrors, error.message);
    } else {
      showAlert(details.stock || details.items || error.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (error.status === 409) {
      toast('Stock changed while you were checking out. Review your bag.', { type: 'error' });
    }

    setLoading(false);
  }
});

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

form.dataset.ready = 'true';

(async function init() {
  let currentUser = null;
  try {
    const data = await api('/api/auth/me');
    currentUser = data.user;
  } catch {
    currentUser = null;
  }

  if (!currentUser) {
    window.location.replace(`/login.html?next=${encodeURIComponent('/checkout.html')}`);
    return;
  }

  const cart = getCart();
  if (!cart.length) {
    window.location.replace('/cart.html');
    return;
  }

  const nameField = field('name');
  const emailField = field('email');
  if (nameField && !nameField.value) nameField.value = currentUser.name;
  if (emailField && !emailField.value) emailField.value = currentUser.email;

  submitButton.disabled = true;

  const resolved = await Promise.all(
    cart.map(async (item) => {
      try {
        const data = await api(`/api/products/${encodeURIComponent(item.id)}`);
        return { item, product: data.product };
      } catch {
        return { item, product: null };
      }
    })
  );

  const lines = [];
  let adjusted = false;

  for (const { item, product } of resolved) {
    if (!product || product.stock <= 0) {
      removeFromCart(item.id);
      adjusted = true;
      continue;
    }
    if (item.qty > product.stock) {
      setQty(item.id, product.stock);
      adjusted = true;
    }
    lines.push({ product, qty: Math.min(item.qty, product.stock) });
  }

  if (!lines.length) {
    window.location.replace('/cart.html');
    return;
  }

  if (adjusted) {
    toast('Some items were updated because availability changed.', { type: 'error' });
  }

  summary = calculate(lines);
  renderSummary();
})();
