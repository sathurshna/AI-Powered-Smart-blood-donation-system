const BASE = '/api/auth';

/**
 * Register a new user.
 * @param {string} email
 * @param {string} password
 * @param {'donor'|'hospital'} role
 * @returns {Promise<{message: string, user: {id: number, email: string, role: 'donor'|'hospital'|'admin'}}>}
 */
export async function registerUser(email, password, role) {
  const res = await fetch(`${BASE}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Registration failed');
  return data;
}

/**
 * Log in an existing user.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{token: string, user: {id: number, email: string, role: 'donor'|'hospital'|'admin'}}>}
 */
export async function loginUser(email, password) {
  const res = await fetch(`${BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');
  return data;
}

/** Save JWT token to localStorage */
export function saveToken(token) {
  localStorage.setItem('token', token);
}

/** Get JWT token from localStorage */
export function getToken() {
  return localStorage.getItem('token');
}

/** Remove token (logout) */
export function clearToken() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

/** Save user object to localStorage */
export function saveUser(user) {
  localStorage.setItem('user', JSON.stringify(user));
}

/** Get user object from localStorage */
export function getUser() {
  const raw = localStorage.getItem('user');
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Returns an Authorization header object for authenticated API calls */
export function authHeader() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
