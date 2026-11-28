/**
 * Tiny fetch wrapper for the Nova API.
 * Throws an Error with `.status` and `.details` when the server responds with an error.
 */
export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(path, { ...options, headers });
  } catch (error) {
    const wrapped = new Error('Could not reach the store. Check your connection and try again.');
    wrapped.status = 0;
    throw wrapped;
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const error = new Error((data && data.error) || `Request failed (${response.status}).`);
    error.status = response.status;
    error.details = data && data.details ? data.details : null;
    throw error;
  }

  return data;
}
