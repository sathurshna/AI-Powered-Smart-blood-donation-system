import { authHeader } from './auth.service';

const BASE = '/api/hospitals';

/**
 * Fetch hospital profile for the logged in hospital user.
 */
export async function getHospitalProfile() {
  const res = await fetch(`${BASE}/profile`, {
    headers: { ...authHeader() },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch hospital profile');
  return data;
}

/**
 * Create initial hospital profile.
 */
export async function createHospitalProfile(profileData) {
  const res = await fetch(`${BASE}/profile`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader(),
    },
    body: JSON.stringify(profileData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create hospital profile');
  return data;
}

/**
 * Update existing hospital profile.
 */
export async function updateHospitalProfile(profileData) {
  const res = await fetch(`${BASE}/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader(),
    },
    body: JSON.stringify(profileData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update hospital profile');
  return data;
}
