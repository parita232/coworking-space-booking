// Simple API helper — all backend calls go through this file

const API_URL = import.meta.env.VITE_API_URL || '/api';

function getTokens() {
  return {
    accessToken: localStorage.getItem('accessToken'),
    refreshToken: localStorage.getItem('refreshToken'),
  };
}

function saveTokens(accessToken, refreshToken) {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
}

function clearTokens() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
}

async function refreshAccessToken() {
  const { refreshToken } = getTokens();
  if (!refreshToken) return null;

  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.ok) {
    clearTokens();
    return null;
  }

  const json = await res.json();
  saveTokens(json.data.accessToken, json.data.refreshToken);
  localStorage.setItem('user', JSON.stringify(json.data.user));
  return json.data.accessToken;
}

async function request(path, options = {}) {
  const { accessToken } = getTokens();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Cannot connect to server. Is the backend running on port 5000?');
  }

  // If token expired, try refresh once
  if (res.status === 401 && accessToken) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.Authorization = `Bearer ${newToken}`;
      try {
        res = await fetch(`${API_URL}${path}`, { ...options, headers });
      } catch {
        throw new Error('Cannot connect to server. Is the backend running on port 5000?');
      }
    }
  }

  let json;
  try {
    json = await res.json();
  } catch {
    throw new Error('Invalid response from server');
  }

  if (!res.ok) {
    const message = json.message || 'Something went wrong';
    const error = new Error(message);
    error.errors = json.errors;
    throw error;
  }

  return json;
}

// --- Auth ---
export async function login(email, password) {
  const json = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  saveTokens(json.data.accessToken, json.data.refreshToken);
  localStorage.setItem('user', JSON.stringify(json.data.user));
  return json.data.user;
}

export async function register(name, email, password) {
  const json = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
  // Registration does NOT create a session — the user must log in after.
  return json.data.user;
}

export async function logout() {
  const { refreshToken } = getTokens();
  try {
    if (refreshToken) {
      await request('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
    }
  } finally {
    clearTokens();
  }
}

export function getStoredUser() {
  const raw = localStorage.getItem('user');
  return raw ? JSON.parse(raw) : null;
}

// --- Spaces ---
export function getSpaces(params = {}) {
  const query = new URLSearchParams(params).toString();
  return request(`/spaces?${query}`);
}

export function getSpace(id) {
  return request(`/spaces/${id}`);
}

export function createSpace(data) {
  return request('/spaces', { method: 'POST', body: JSON.stringify(data) });
}

export function updateSpace(id, data) {
  return request(`/spaces/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export function deleteSpace(id) {
  return request(`/spaces/${id}`, { method: 'DELETE' });
}

// --- Bookings ---
export function getAvailability(spaceId, date) {
  return request(`/bookings/availability/${spaceId}?date=${date}`);
}

export function createBooking(data) {
  return request('/bookings', { method: 'POST', body: JSON.stringify(data) });
}

export function getMyBookings(params = {}) {
  const query = new URLSearchParams(params).toString();
  return request(`/bookings/my?${query}`);
}

export function cancelBooking(id) {
  return request(`/bookings/${id}/cancel`, { method: 'PATCH' });
}

export function getAllBookings(params = {}) {
  const query = new URLSearchParams(params).toString();
  return request(`/bookings?${query}`);
}

export function reviewBooking(id, action, rejectionReason = '') {
  return request(`/bookings/${id}/review`, {
    method: 'PATCH',
    body: JSON.stringify({ action, rejectionReason }),
  });
}

// --- Maintenance ---
export function getMaintenanceBlocks(spaceId = '') {
  const query = spaceId ? `?spaceId=${spaceId}` : '';
  return request(`/maintenance${query}`);
}

export function createMaintenanceBlock(data) {
  return request('/maintenance', { method: 'POST', body: JSON.stringify(data) });
}

export function deleteMaintenanceBlock(id) {
  return request(`/maintenance/${id}`, { method: 'DELETE' });
}
