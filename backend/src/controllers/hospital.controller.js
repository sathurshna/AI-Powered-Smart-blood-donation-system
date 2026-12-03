const { getHospitalProfile, createHospitalProfile, updateHospitalProfile } = require('../services/hospital.service');

function parseCoordinates(body) {
  const hasLatitude = Object.prototype.hasOwnProperty.call(body, 'latitude');
  const hasLongitude = Object.prototype.hasOwnProperty.call(body, 'longitude');
  if (hasLatitude !== hasLongitude) {
    return { error: 'Provide both hospital coordinates, or clear both.' };
  }
  if (!hasLatitude) return { hasCoordinates: false };

  const latitudeEmpty = body.latitude === null || body.latitude === '';
  const longitudeEmpty = body.longitude === null || body.longitude === '';
  if (latitudeEmpty && longitudeEmpty) {
    return { hasCoordinates: true, latitude: null, longitude: null };
  }
  if (latitudeEmpty || longitudeEmpty) {
    return { error: 'Provide both hospital coordinates, or clear both.' };
  }

  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return { error: 'Latitude must be between -90 and 90.' };
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return { error: 'Longitude must be between -180 and 180.' };
  }
  return { hasCoordinates: true, latitude, longitude };
}

async function getProfile(req, res) {
  try {
    const profile = await getHospitalProfile(req.user.userId);
    res.json(profile);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
}

async function createProfile(req, res) {
  try {
    const { name, address, phone } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'name is required' });
    }
    const coordinates = parseCoordinates(req.body);
    if (coordinates.error) return res.status(400).json({ error: coordinates.error });
    const profile = await createHospitalProfile(req.user.userId, {
      name,
      address,
      phone,
      latitude: coordinates.latitude ?? null,
      longitude: coordinates.longitude ?? null,
    });
    res.status(201).json(profile);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

async function updateProfile(req, res) {
  try {
    const coordinates = parseCoordinates(req.body);
    if (coordinates.error) return res.status(400).json({ error: coordinates.error });
    const updates = coordinates.hasCoordinates
      ? { ...req.body, latitude: coordinates.latitude, longitude: coordinates.longitude }
      : req.body;
    const profile = await updateHospitalProfile(req.user.userId, updates);
    res.json(profile);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

module.exports = { getProfile, createProfile, updateProfile };
