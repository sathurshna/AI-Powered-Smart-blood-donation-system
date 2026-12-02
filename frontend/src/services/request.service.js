import { authHeader } from './auth.service';

const BASE = '/api/requests';

/**
 * Create a new blood donation request.
 * @param {{blood_group: string, units_needed: number, urgency: string, latitude?: number, longitude?: number}} requestData
 */
export async function createBloodRequest(requestData) {
  const res = await fetch(`${BASE}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader(),
    },
    body: JSON.stringify(requestData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create blood request');
  return data;
}

/**
 * Fetch requests created by the current hospital.
 */
export async function getMyRequests() {
  const res = await fetch(`${BASE}/mine`, {
    headers: { ...authHeader() },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch hospital requests');
  return data;
}

/**
 * Update request status (e.g. 'matched', 'completed', 'cancelled').
 * @param {number|string} requestId
 * @param {'matched'|'completed'|'cancelled'} status
 */
export async function updateRequestStatus(requestId, status) {
  const res = await fetch(`${BASE}/${requestId}/status`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader(),
    },
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update request status');
  return data;
}

/**
 * Open hospital requests compatible with the logged-in donor's blood group.
 */
export async function getNearbyRequests() {
  const res = await fetch(`${BASE}/nearby`, {
    headers: { ...authHeader() },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch nearby requests');
  return data;
}

/**
 * Donor accepts an open blood request.
 * @param {number|string} requestId
 */
export async function acceptBloodRequest(requestId) {
  const res = await fetch(`/api/donations/requests/${requestId}/accept`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader(),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to accept request');
  return data;
}

/**
 * Fetch matched donors for a request.
 * @param {number|string} requestId
 */
export async function getRequestMatches(requestId) {
  const res = await fetch(`${BASE}/${requestId}/matches`, {
    headers: { ...authHeader() },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch request matches');
  return data;
}
