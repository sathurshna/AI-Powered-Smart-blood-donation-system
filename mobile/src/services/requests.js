const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5001/api';

async function request(path, token, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new Error(`Could not reach the API at ${API_BASE_URL}. Check the server and EXPO_PUBLIC_API_URL.`);
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Could not complete the request.');
  }
  return data;
}

export function getNearbyRequests(token) {
  return request('/requests/nearby', token);
}

export function acceptBloodRequest(token, requestId) {
  return request(`/donations/requests/${encodeURIComponent(requestId)}/accept`, token, {
    method: 'POST',
  });
}
