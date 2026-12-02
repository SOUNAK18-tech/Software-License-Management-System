
const API_BASE = `${(
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '')}/api`;

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('slms_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE}/api${endpoint}`, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new Error(
      'Unable to reach the server. Please verify the backend is running.'
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const authApi = {
  getSetupStatus: () => request('/auth/setup-status'),

  login: (payload) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request('/auth/me'),

  listUsers: () => request('/auth/users'),

  createUser: (payload) =>
    request('/auth/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const licenseApi = {
  list: ({ search = '', status = 'All' } = {}) => {
    const params = new URLSearchParams();

    if (search.trim()) params.set('search', search.trim());
    if (status && status !== 'All') params.set('status', status);

    const qs = params.toString();

    return request(`/licenses${qs ? `?${qs}` : ''}`);
  },

  getById: (id) => request(`/licenses/${id}`),

  create: (payload) =>
    request('/licenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id, payload) =>
    request(`/licenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  remove: (id) =>
    request(`/licenses/${id}`, {
      method: 'DELETE',
    }),
};
