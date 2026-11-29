const TOKEN_KEY = 'rh_auth_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`/api${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({ success: false, error: 'Invalid server response' }));
  if (!res.ok || data.success === false) {
    throw new Error(data.error || (data.errors && data.errors[0]) || `Request failed (${res.status})`);
  }
  return data;
}

export async function uploadImages(files) {
  const formData = new FormData();
  Array.from(files).forEach(file => formData.append('images', file));
  return apiRequest('/upload', {
    method: 'POST',
    body: formData,
  });
}
