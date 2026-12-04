import { authHeader } from './auth.service';

const BASE = '/api/donors';

/**
 * Fetch the logged-in donor profile.
 * Returns null when the donor has not created a profile yet.
 */
export async function getDonorProfile() {
  const res = await fetch(`${BASE}/profile`, {
    headers: { ...authHeader() },
  });
  const data = await res.json();
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(data.error || 'Failed to fetch donor profile');
  return data;
}

/**
 * Create the donor profile. Name and blood group are required.
 */
export async function createDonorProfile(profileData) {
  const res = await fetch(`${BASE}/profile`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader(),
    },
    body: JSON.stringify(profileData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create donor profile');
  return data;
}

/**
 * Update profile fields or availability.
 * Only include the fields that should change.
 */
export async function updateDonorProfile(profileData) {
  const res = await fetch(`${BASE}/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader(),
    },
    body: JSON.stringify(profileData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update donor profile');
  return data;
}
