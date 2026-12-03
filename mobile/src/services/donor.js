const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5001/api';

async function requestProfile(method, token, profile) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/donors/profile`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(profile ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(profile ? { body: JSON.stringify(profile) } : {}),
    });
  } catch {
    throw new Error(`Could not reach the API at ${API_BASE_URL}. Check the server and EXPO_PUBLIC_API_URL.`);
  }

  const data = await response.json();
  if (!response.ok) {
    if (method === 'GET' && response.status === 404 && data.error === 'Donor profile not found') {
      return null;
    }
    throw new Error(data.error || 'Could not load donor profile.');
  }
  return data;
}

export function getDonorProfile(token) {
  return requestProfile('GET', token);
}

export function createDonorProfile(token, profile) {
  return requestProfile('POST', token, profile);
}

export function updateDonorProfile(token, profile) {
  return requestProfile('PUT', token, profile);
}
