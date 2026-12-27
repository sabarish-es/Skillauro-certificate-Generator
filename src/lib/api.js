const TOKEN_KEY = 'ska_auth_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const resp = await fetch(path, {
    credentials: 'include',
    ...options,
    headers,
  });
  let data = null;
  const contentType = resp.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await resp.json();
  } else {
    const text = await resp.text();
    data = { text };
  }
  if (!resp.ok) {
    const err = new Error(data?.error || data?.message || `Request failed (${resp.status})`);
    err.status = resp.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  // Public
  publicInfo: () => request('/api/public/info'),
  verifyCertificate: (id, fresh = false) =>
    request(`/api/public/verify/${encodeURIComponent(id)}${fresh ? '?fresh=1' : ''}`),

  // Auth
  login: async (email, password) => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.token) setToken(res.token);
    return res;
  },
  logout: async () => {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } finally {
      setToken('');
    }
  },
  me: () => request('/api/auth/me'),
  changePassword: (currentPassword, newPassword) =>
    request('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  listUsers: () => request('/api/auth/users'),
  createUser: (payload) =>
    request('/api/auth/users', { method: 'POST', body: JSON.stringify(payload) }),
  deleteUser: (id) => request(`/api/auth/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Settings
  getSettings: () => request('/api/settings'),
  saveSettings: (payload) =>
    request('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  // Records
  getRecords: () => request('/api/records'),
  saveRecord: (payload) =>
    request('/api/records', { method: 'POST', body: JSON.stringify(payload) }),
  updateRecord: (id, payload) =>
    request(`/api/records/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteRecord: (id) =>
    request(`/api/records/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  bulkImport: (records) =>
    request('/api/records/bulk-import', {
      method: 'POST',
      body: JSON.stringify({ records }),
    }),

  // Google Sheet proxy
  fetchSheet: (payload = {}) =>
    request('/api/sheet/fetch', { method: 'POST', body: JSON.stringify(payload) }),
  lookupInSheet: (certificateId) =>
    request(`/api/sheet/lookup/${encodeURIComponent(certificateId)}`),
  pushToWebhook: (payload = {}) =>
    request('/api/sheet/push', { method: 'POST', body: JSON.stringify(payload) }),
  testWebhook: (webhookUrl) =>
    request('/api/sheet/test-webhook', {
      method: 'POST',
      body: JSON.stringify({ webhookUrl }),
    }),
};
