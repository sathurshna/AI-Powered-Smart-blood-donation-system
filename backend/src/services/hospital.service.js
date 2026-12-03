const pool = require('../config/db');

async function getHospitalProfile(userId) {
  const result = await pool.query(
    'SELECT id, name, address, phone, latitude, longitude FROM hospitals WHERE user_id = $1',
    [userId]
  );
  if (result.rows.length === 0) {
    throw new Error('Hospital profile not found');
  }
  return result.rows[0];
}

async function createHospitalProfile(userId, { name, address, phone, latitude, longitude }) {
  const result = await pool.query(
    `INSERT INTO hospitals (user_id, name, address, phone, latitude, longitude)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, name, address, phone, latitude, longitude`,
    [userId, name, address, phone, latitude ?? null, longitude ?? null]
  );
  return result.rows[0];
}

async function updateHospitalProfile(userId, updates) {
  const { name, address, phone } = updates;
  const hasCoordinates = Object.prototype.hasOwnProperty.call(updates, 'latitude')
    && Object.prototype.hasOwnProperty.call(updates, 'longitude');
  const result = await pool.query(
    `UPDATE hospitals
     SET name = COALESCE($1, name),
         address = COALESCE($2, address),
         phone = COALESCE($3, phone),
         latitude = CASE WHEN $4 THEN $5 ELSE latitude END,
         longitude = CASE WHEN $4 THEN $6 ELSE longitude END
     WHERE user_id = $7
     RETURNING id, name, address, phone, latitude, longitude`,
    [name, address, phone, hasCoordinates, updates.latitude ?? null, updates.longitude ?? null, userId]
  );
  if (result.rows.length === 0) {
    throw new Error('Hospital profile not found');
  }
  return result.rows[0];
}

module.exports = { getHospitalProfile, createHospitalProfile, updateHospitalProfile };