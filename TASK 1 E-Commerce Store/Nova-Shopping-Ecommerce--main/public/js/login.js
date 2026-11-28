import { api } from './api.js';
import { mountChrome } from './ui.js';
import {
  attachErrorClearing,
  clearFormErrors,
  fieldValue,
  safeNext,
  showAlert,
  showErrors,
} from './auth-common.js';

mountChrome();

const form = document.getElementById('login-form');
const alertBox = document.getElementById('form-alert');
const submitButton = document.getElementById('submit');
const next = safeNext();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const registerLink = document.getElementById('register-link');
if (registerLink) {
  registerLink.href = `/register.html?next=${encodeURIComponent(next)}`;
}

attachErrorClearing(form, alertBox);
form.dataset.ready = 'true';

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = fieldValue(form, 'email').toLowerCase();
  const password = fieldValue(form, 'password');
  const errors = {};

  if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Enter your password.';

  if (Object.keys(errors).length) {
    showErrors(form, alertBox, errors);
    return;
  }

  clearFormErrors(form, alertBox);
  submitButton.disabled = true;
  submitButton.textContent = 'Signing in…';

  try {
    await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    window.location.assign(next);
  } catch (error) {
    const details = error.details || {};
    if (details.email || details.password) {
      showErrors(form, alertBox, details, error.message);
    } else {
      showAlert(alertBox, error.message);
    }
    submitButton.disabled = false;
    submitButton.textContent = 'Sign in';
  }
});
