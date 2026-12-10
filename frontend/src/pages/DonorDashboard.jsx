import { useState, useEffect, useCallback } from 'react';
import { getDonorProfile, createDonorProfile, updateDonorProfile } from '../services/donor.service';
import { getNearbyRequests, acceptBloodRequest } from '../services/request.service';
import {
  BloodDropIcon,
  DonorIcon,
  PhoneIcon,
  MapPinIcon,
  RefreshCwIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  HospitalIcon,
} from '../components/Icons';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const URGENCY_LEVELS = [
  { value: 'low', label: 'Routine', color: '#10b981', bg: '#ecfdf5' },
  { value: 'medium', label: 'Medium', color: '#f59e0b', bg: '#fffbeb' },
  { value: 'high', label: 'High', color: '#ea580c', bg: '#fff7ed' },
  { value: 'critical', label: 'Critical', color: '#dc2626', bg: '#fef2f2' },
];

const inputStyle = {
  width: '100%',
  height: '40px',
  padding: '0.5rem 0.75rem',
  borderRadius: '8px',
  border: '1.5px solid #cbd5e1',
  outline: 'none',
  boxSizing: 'border-box',
};

function formatLocation(profile) {
  if (!profile || profile.latitude == null || profile.longitude == null) return 'Location not set';
  const lat = Number(profile.latitude);
  const lng = Number(profile.longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return 'Location not set';
  return 'Set for nearby matching';
}

function formatDistance(km) {
  if (km === null || km === undefined) return '—';
  const value = Number(km);
  if (Number.isNaN(value)) return '—';
  if (value < 1) return `${Math.round(value * 1000)} m`;
  return `${value.toFixed(1)} km`;
}

function DonorDashboard({ user, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [showManualCoordinates, setShowManualCoordinates] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    blood_group: 'O+',
    latitude: '',
    longitude: '',
  });
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [locating, setLocating] = useState(false);

  const [nearby, setNearby] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [acceptingId, setAcceptingId] = useState(null);
  const [acceptMessage, setAcceptMessage] = useState('');

  const loadNearby = useCallback(async () => {
    setRequestsLoading(true);
    setRequestError('');
    try {
      const data = await getNearbyRequests();
      setNearby(data.requests || []);
    } catch (err) {
      setRequestError(err.message || 'Failed to load matching requests');
    } finally {
      setRequestsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getDonorProfile()
      .then((data) => {
        if (!active) return;
        setProfileError('');
        setProfile(data);
        if (data) {
          setProfileForm({
            name: data.name || '',
            phone: data.phone || '',
            blood_group: data.blood_group || 'O+',
            latitude: data.latitude == null ? '' : String(data.latitude),
            longitude: data.longitude == null ? '' : String(data.longitude),
          });
          loadNearby();
        } else {
          setIsEditingProfile(true);
          setNearby([]);
        }
      })
      .catch((err) => {
        if (active) setProfileError(err.message || 'Failed to load donor profile');
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadNearby]);

  function buildProfilePayload() {
    const payload = {
      name: profileForm.name.trim(),
      phone: profileForm.phone.trim(),
      blood_group: profileForm.blood_group,
    };
    if (profileForm.latitude !== '') payload.latitude = parseFloat(profileForm.latitude);
    if (profileForm.longitude !== '') payload.longitude = parseFloat(profileForm.longitude);
    return payload;
  }

  function handleUseCurrentLocation() {
    setProfileError('');
    setProfileMessage('');

    if (!window.isSecureContext) {
      setProfileError('Location access requires HTTPS or localhost. You can enter coordinates manually if needed.');
      return;
    }
    if (!navigator.geolocation) {
      setProfileError('Location access is not available in this browser. You can enter coordinates manually if needed.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setProfileForm((current) => ({
          ...current,
          latitude: coords.latitude.toFixed(6),
          longitude: coords.longitude.toFixed(6),
        }));
        setProfileMessage('Current location added. Save your profile to keep it.');
        setLocating(false);
      },
      (locationError) => {
        const message = locationError.code === 1
          ? 'Location permission was denied. Allow access in your browser settings, or enter coordinates manually.'
          : locationError.code === 3
            ? 'Location request timed out. Try again or enter coordinates manually.'
            : 'Could not determine your location. Check device location services or enter coordinates manually.';
        setProfileError(message);
        setLocating(false);
      },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 15000 }
    );
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileMessage('');
    setProfileError('');
    setSavingProfile(true);
    try {
      const payload = buildProfilePayload();
      const saved = profile
        ? await updateDonorProfile(payload)
        : await createDonorProfile(payload);
      setProfile(saved);
      setIsEditingProfile(false);
      setProfileMessage('Donor profile saved.');
      setTimeout(() => setProfileMessage(''), 3500);
      loadNearby();
    } catch (err) {
      setProfileError(err.message || 'Profile update failed');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleToggleAvailability() {
    if (!profile) return;
    setToggling(true);
    setProfileError('');
    try {
      const saved = await updateDonorProfile({ available: !profile.available });
      setProfile(saved);
    } catch (err) {
      setProfileError(err.message || 'Could not update availability');
    } finally {
      setToggling(false);
    }
  }

  async function handleAccept(requestId) {
    setAcceptingId(requestId);
    setAcceptMessage('');
    setRequestError('');
    try {
      await acceptBloodRequest(requestId);
      setAcceptMessage('Request accepted. The hospital is now matched with you.');
      setTimeout(() => setAcceptMessage(''), 4500);
      await loadNearby();
    } catch (err) {
      setRequestError(err.message || 'Could not accept this request');
    } finally {
      setAcceptingId(null);
    }
  }

  const ready = Boolean(profile?.available);
  const criticalCount = nearby.filter((req) => req.urgency === 'critical').length;

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: '3rem' }}>
      <nav style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0.85rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #b91c1c, #991b1b)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(185,28,28,0.25)' }}>
              <BloodDropIcon size={20} color="#ffffff" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: 800, fontSize: '1.2rem', color: '#0f172a', letterSpacing: '-0.02em' }}>
                  SmartBlood
                </span>
                <span style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '6px', fontSize: '0.68rem', fontWeight: 700, padding: '2px 6px', color: '#166534', textTransform: 'uppercase' }}>
                  Donor Console
                </span>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: ready ? '#10b981' : '#94a3b8' }}></span>
                {ready ? 'Ready to donate' : 'Availability off'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#1e293b' }}>
                {profile?.name || user?.email}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                {profile ? `${profile.blood_group} donor` : 'Profile incomplete'}
              </div>
            </div>
            <button
              onClick={onLogout}
              style={{ padding: '0.55rem 1rem', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '8px', color: '#334155', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer' }}
            >
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      <main style={{ maxWidth: '1240px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Blood group</div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#b91c1c', margin: '0.35rem 0' }}>{profile?.blood_group || '—'}</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Used to match hospital requests</div>
          </div>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Matching requests</div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', margin: '0.35rem 0' }}>{profile ? nearby.length : 0}</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Open requests your blood can cover</div>
          </div>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Critical nearby</div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#dc2626', margin: '0.35rem 0' }}>{criticalCount}</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Life-threatening requests in this list</div>
          </div>
        </section>

        <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem 1.5rem', marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#fee2e2', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <DonorIcon size={18} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>Donor profile</h3>
                {profile && !isEditingProfile && (
                  <div style={{ fontSize: '0.85rem', color: '#64748b', display: 'flex', gap: '16px', marginTop: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span><strong style={{ color: '#0f172a' }}>{profile.name}</strong></span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <BloodDropIcon size={14} color="#b91c1c" /> {profile.blood_group}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <PhoneIcon size={14} /> {profile.phone || 'Phone not set'}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <MapPinIcon size={14} /> {formatLocation(profile)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {profile && (
                <button
                  type="button"
                  onClick={handleToggleAvailability}
                  disabled={toggling}
                  aria-pressed={ready}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    border: ready ? '1px solid #bbf7d0' : '1px solid #e2e8f0',
                    background: ready ? '#f0fdf4' : '#f8fafc',
                    color: ready ? '#166534' : '#475569',
                    borderRadius: '999px',
                    padding: '0.4rem 0.75rem 0.4rem 0.45rem',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: toggling ? 'wait' : 'pointer',
                  }}
                >
                  <span style={{
                    width: '36px',
                    height: '20px',
                    borderRadius: '999px',
                    background: ready ? '#16a34a' : '#cbd5e1',
                    position: 'relative',
                    display: 'inline-block',
                  }}>
                    <span style={{
                      position: 'absolute',
                      top: '2px',
                      left: ready ? '18px' : '2px',
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      background: '#ffffff',
                      transition: 'left 0.15s ease',
                    }} />
                  </span>
                  {toggling ? 'Saving…' : ready ? 'Ready to Donate' : 'Not available'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditingProfile(!isEditingProfile)}
                style={{ background: 'none', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '0.4rem 0.85rem', fontSize: '0.825rem', fontWeight: 600, color: '#334155', cursor: 'pointer' }}
              >
                {isEditingProfile ? 'Close edit' : profile ? 'Edit profile' : 'Complete profile'}
              </button>
            </div>
          </div>

          {profileMessage && (
            <div style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', padding: '0.65rem 1rem', borderRadius: '8px', fontSize: '0.85rem', marginTop: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircleIcon size={16} color="#065f46" />
              {profileMessage}
            </div>
          )}
          {profileError && (
            <div style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '0.65rem 1rem', borderRadius: '8px', fontSize: '0.85rem', marginTop: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangleIcon size={16} color="#991b1b" />
              {profileError}
            </div>
          )}

          {profileLoading && (
            <p style={{ margin: '1rem 0 0', color: '#64748b', fontSize: '0.875rem' }}>Loading profile…</p>
          )}

          {(!profile || isEditingProfile) && !profileLoading && (
            <form onSubmit={handleSaveProfile} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginTop: '1rem', alignItems: 'end' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>Name *</label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>Phone</label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>Blood group *</label>
                <select
                  required
                  value={profileForm.blood_group}
                  onChange={(e) => setProfileForm({ ...profileForm, blood_group: e.target.value })}
                  style={inputStyle}
                >
                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>{group}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>
                  Location for nearby matching
                </label>
                <div style={{ color: '#64748b', fontSize: '0.8rem', lineHeight: 1.5 }}>
                  {profileForm.latitude && profileForm.longitude
                    ? 'Location selected for nearby matching.'
                    : 'Optional. Add your location to help rank nearby requests.'}
                  {' '}Exact coordinates stay hidden unless you choose manual entry.
                </div>
              </div>
              <div>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={locating}
                  style={{
                    height: '40px',
                    padding: '0 1rem',
                    background: locating ? '#fff1f2' : '#fef2f2',
                    color: '#b91c1c',
                    border: '1px solid #fecaca',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.825rem',
                    cursor: locating ? 'wait' : 'pointer',
                    width: '100%',
                  }}
                >
                  {locating
                    ? 'Finding location…'
                    : profileForm.latitude && profileForm.longitude
                      ? 'Update my current location'
                      : 'Use my current location'}
                </button>
              </div>
              <div>
                <button
                  type="button"
                  aria-expanded={showManualCoordinates}
                  onClick={() => setShowManualCoordinates((visible) => !visible)}
                  style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, padding: '0.4rem 0', textDecoration: 'underline' }}
                >
                  {showManualCoordinates ? 'Hide manual coordinates' : 'Enter coordinates manually'}
                </button>
              </div>
              {showManualCoordinates && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>Latitude</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="Latitude"
                      value={profileForm.latitude}
                      onChange={(e) => setProfileForm({ ...profileForm, latitude: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>Longitude</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="Longitude"
                      value={profileForm.longitude}
                      onChange={(e) => setProfileForm({ ...profileForm, longitude: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                </>
              )}
              <button
                type="submit"
                disabled={savingProfile}
                style={{ height: '40px', padding: '0 1.25rem', background: '#b91c1c', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.875rem', cursor: savingProfile ? 'wait' : 'pointer' }}
              >
                {savingProfile ? 'Saving…' : profile ? 'Save profile' : 'Create profile'}
              </button>
            </form>
          )}
        </section>

        <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#fee2e2', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HospitalIcon size={18} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>Nearby matching requests</h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.825rem', color: '#64748b' }}>
                  Open hospital requests your blood group can fulfill
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadNearby}
              disabled={requestsLoading || !profile}
              style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 10px', cursor: profile ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}
            >
              <RefreshCwIcon size={14} />
              <span>{requestsLoading ? 'Syncing…' : 'Refresh'}</span>
            </button>
          </div>

          {profile && !ready && (
            <div style={{ background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem' }}>
              Ready to Donate is off. You can still review requests. Turn it on before you accept one.
            </div>
          )}

          {acceptMessage && (
            <div style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem' }}>
              {acceptMessage}
            </div>
          )}
          {requestError && (
            <div style={{ background: '#fef2f2', color: '#991b1b', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem' }}>
              {requestError}
            </div>
          )}

          {!profile ? (
            <div style={{ textAlign: 'center', padding: '3rem 1.5rem', background: '#f8fafc', borderRadius: '12px', border: '1.5px dashed #cbd5e1' }}>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e293b' }}>Create your profile first</div>
              <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>Matching requests appear after your blood group and location are saved.</div>
            </div>
          ) : nearby.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1.5rem', background: '#f8fafc', borderRadius: '12px', border: '1.5px dashed #cbd5e1' }}>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e293b' }}>
                {requestsLoading ? 'Looking for requests…' : 'No open requests match your blood group'}
              </div>
              <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>
                Refresh after a hospital posts a compatible request.
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1.5px solid #e2e8f0', color: '#475569' }}>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Hospital</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Blood type</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Units</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Urgency</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Distance</th>
                    <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {nearby.map((req) => {
                    const urgency = URGENCY_LEVELS.find((item) => item.value === req.urgency) || URGENCY_LEVELS[1];
                    const busy = acceptingId === req.id;
                    return (
                      <tr key={req.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '0.85rem 0.5rem' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{req.hospital_name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{req.hospital_address || 'Address not listed'}</div>
                        </td>
                        <td style={{ padding: '0.85rem 0.5rem', fontWeight: 800, color: '#b91c1c', fontSize: '1.05rem' }}>{req.blood_group}</td>
                        <td style={{ padding: '0.85rem 0.5rem', fontWeight: 600 }}>{req.units_needed}</td>
                        <td style={{ padding: '0.85rem 0.5rem' }}>
                          <span style={{ background: urgency.bg, color: urgency.color, padding: '3px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, textTransform: 'capitalize' }}>
                            {urgency.label}
                          </span>
                        </td>
                        <td style={{ padding: '0.85rem 0.5rem', color: '#334155' }}>{formatDistance(req.distance_km)}</td>
                        <td style={{ padding: '0.85rem 0.5rem', textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={() => handleAccept(req.id)}
                            disabled={!ready || busy || acceptingId !== null}
                            title={ready ? 'Accept this request' : 'Turn Ready to Donate on first'}
                            style={{
                              background: ready ? '#b91c1c' : '#e2e8f0',
                              color: ready ? '#ffffff' : '#64748b',
                              border: 'none',
                              borderRadius: '8px',
                              padding: '0.45rem 0.8rem',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              cursor: ready && !busy ? 'pointer' : 'not-allowed',
                            }}
                          >
                            {busy ? 'Accepting…' : 'Accept Request'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default DonorDashboard;
