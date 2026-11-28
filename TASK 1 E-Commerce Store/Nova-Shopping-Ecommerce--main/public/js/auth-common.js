import { icon } from './ui.js';

/** Only allow same-site relative redirects. */
export function safeNext(fallback = '/account.html') {
  const raw = new URLSearchParams(window.location.search).get('next');
  if (raw && raw.startsWith('/') && !raw.startsWith('//') && !raw.startsWith('/\\')) {
    return raw;
  }
  return fallback;
}

export function clearFormErrors(form, alertBox) {
  if (alertBox) {
    alertBox.hidden = true;
    alertBox.innerHTML = '';
  }
  form.querySelectorAll('.field.is-invalid').forEach((element) => element.classList.remove('is-invalid'));
  form.querySelectorAll('.field-error').forEach((element) => {
    element.textContent = '';
  });
}

export function showAlert(alertBox, message) {
  if (!alertBox) return;
  alertBox.innerHTML = `${icon('alert', 16)}<span>${escape(message)}</span>`;
  alertBox.hidden = false;
}

export function showErrors(form, alertBox, errors, message = 'Please review the highlighted fields.') {
  clearFormErrors(form, alertBox);
  let firstField = null;

  for (const [key, text] of Object.entries(errors)) {
    const target = form.querySelector(`[data-error-for="${key}"]`);
    if (!target) continue;
    target.textContent = text;
    const wrapper = target.closest('.field');
    if (wrapper) wrapper.classList.add('is-invalid');
    if (!firstField) firstField = wrapper;
  }

  showAlert(alertBox, message);

  if (firstField) {
    const input = firstField.querySelector('input, select');
    if (input) input.focus({ preventScroll: true });
    firstField.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else if (alertBox) {
    alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

export function attachErrorClearing(form, alertBox) {
  form.addEventListener('input', (event) => {
    const wrapper = event.target.closest('.field');
    if (!wrapper) return;
    wrapper.classList.remove('is-invalid');
    const target = wrapper.querySelector('.field-error');
    if (target) target.textContent = '';
    if (alertBox) {
      alertBox.hidden = true;
      alertBox.innerHTML = '';
    }
  });
}

export function fieldValue(form, name) {
  const input = form.querySelector(`[name="${name}"]`);
  return input && input.value ? input.value.trim() : '';
}

function escape(value) {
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
      default:
        return '&#39;';
    }
  });
}
