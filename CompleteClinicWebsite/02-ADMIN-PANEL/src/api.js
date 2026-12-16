export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const STORAGE_KEY = 'vivek-clinic-admin-session';

let session = loadSession();
let refreshPromise = null;

function loadSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persist(next) {
  session = next;
  try {
    if (next) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked in strict privacy modes. The in-memory session still works.
  }
}

export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getSession() {
  return session;
}

export function setSessionProfile(profile) {
  if (!session) return;
  persist({ ...session, profile });
}

async function refreshSession() {
  if (!session?.refresh_token) {
    throw new ApiError('Your session has expired. Please sign in again.', 401);
  }
  if (!refreshPromise) {
    refreshPromise = (async () => {
      let response;
      try {
        response = await fetch(`${API_URL}/admin/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ refresh_token: session.refresh_token }),
        });
      } catch {
        throw new ApiError('Could not reach the API server to refresh your session.', 0);
      }
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.session) {
        persist(null);
        window.dispatchEvent(new Event('admin:logout'));
        throw new ApiError('Your session has expired. Please sign in again.', 401);
      }
      persist({ ...data.session, profile: data.profile || session.profile });
      return data;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function apiRequest(path, { method = 'GET', body, auth = true, retry = true } = {}) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers = { Accept: 'application/json' };
  if (auth && session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Could not reach the API server. Check your internet connection and try again.', 0);
  }

  if (response.status === 401 && auth && retry && session?.refresh_token) {
    await refreshSession();
    return apiRequest(path, { method, body, auth, retry: false });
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
    if (response.status === 401 && auth) {
      persist(null);
      window.dispatchEvent(new Event('admin:logout'));
    }
    throw new ApiError(
      data?.error?.message || `The request failed (${response.status}).`,
      response.status,
      data?.error?.details || null,
    );
  }

  return data;
}

export async function loginRequest(email, password) {
  const data = await apiRequest('/admin/auth/login', {
    method: 'POST',
    auth: false,
    retry: false,
    body: { email, password },
  });
  persist({ ...data.session, profile: data.profile });
  return data;
}

export async function logoutRequest() {
  try {
    await apiRequest('/admin/auth/logout', { method: 'POST', retry: false });
  } catch {
    // Local sign-out must still work when the session already expired.
  } finally {
    persist(null);
  }
}

export const adminApi = {
  get: (path) => apiRequest(path),
  post: (path, body) => apiRequest(path, { method: 'POST', body }),
  put: (path, body) => apiRequest(path, { method: 'PUT', body }),
  patch: (path, body) => apiRequest(path, { method: 'PATCH', body }),
  delete: (path) => apiRequest(path, { method: 'DELETE' }),
  upload(file, folder = 'general') {
    const form = new FormData();
    form.append('file', file);
    form.append('folder', folder);
    return apiRequest('/admin/media/upload', { method: 'POST', body: form });
  },
  refreshProfile: () => apiRequest('/admin/auth/me'),
  updateProfile: (full_name) => apiRequest('/admin/auth/profile', { method: 'PUT', body: { full_name } }),
  changePassword: (payload) => apiRequest('/admin/auth/change-password', { method: 'POST', body: payload }),
};
