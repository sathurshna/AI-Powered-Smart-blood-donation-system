const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5001/api';

async function postAuth(path, payload) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(`Could not reach the API at ${API_BASE_URL}. Check the server and EXPO_PUBLIC_API_URL.`);
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || (path === 'login' ? 'Login failed' : 'Registration failed'));
  }
  return data;
}

export async function login(email, password) {
  return postAuth('login', { email, password });
}

export async function registerDonor(email, password) {
  return postAuth('register', { email, password, role: 'donor' });
}
