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

const form = document.getElementById('register-form');
const alertBox = document.getElementById('form-alert');
const submitButton = document.getElementById('submit');
const next = safeNext();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const loginLink = document.getElementById('login-link');
if (loginLink) {
  loginLink.href = `/login.html?next=${encodeURIComponent(next)}`;
}

attachErrorClearing(form, alertBox);
form.dataset.ready = 'true';

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const name = fieldValue(form, 'name');
  const email = fieldValue(form, 'email').toLowerCase();
  const password = fieldValue(form, 'password');
  const confirm = fieldValue(form, 'confirm');
  const errors = {};

  if (name.length < 2) errors.name = 'Enter your full name.';
  if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  if (password.length < 8) errors.password = 'Use at least 8 characters.';
  if (confirm !== password) errors.confirm = 'Passwords do not match.';

  if (Object.keys(errors).length) {
    showErrors(form, alertBox, errors);
    return;
  }

  clearFormErrors(form, alertBox);
  submitButton.disabled = true;
  submitButton.textContent = 'Creating your account…';

  try {
    await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    window.location.assign(next);
  } catch (error) {
    const details = error.details || {};
    if (details.name || details.email || details.password) {
      showErrors(form, alertBox, details, error.message);
    } else {
      showAlert(alertBox, error.message);
    }
    submitButton.disabled = false;
    submitButton.textContent = 'Create account';
  }
});
