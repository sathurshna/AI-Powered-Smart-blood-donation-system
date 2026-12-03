import { useState, useEffect } from 'react';
import { getHospitalProfile, createHospitalProfile, updateHospitalProfile } from '../services/hospital.service';
import { createBloodRequest, getMyRequests, updateRequestStatus, getRequestMatches } from '../services/request.service';
import {
  BloodDropIcon,
  HeartPulseIcon,
  SparklesIcon,
  HospitalIcon,
  PhoneIcon,
  MapPinIcon,
  RefreshCwIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  XIcon,
  ArrowRightIcon,
} from '../components/Icons';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const URGENCY_LEVELS = [
  { value: 'low', label: 'Routine', color: '#10b981', bg: '#ecfdf5', desc: 'Standard reserve' },
  { value: 'medium', label: 'Medium', color: '#f59e0b', bg: '#fffbeb', desc: 'Required in 24h' },
  { value: 'high', label: 'High', color: '#ea580c', bg: '#fff7ed', desc: 'Urgent surgery' },
  { value: 'critical', label: 'Critical', color: '#dc2626', bg: '#fef2f2', desc: 'Life-threatening' },
];

function HospitalDashboard({ user, onLogout }) {
  // Profile state
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({
    name: '',
    address: '',
    phone: '',
    latitude: '',
    longitude: '',
  });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [showManualCoordinates, setShowManualCoordinates] = useState(false);
  const [locating, setLocating] = useState(false);

  // Requests state
  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Create Request form state
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [unitsNeeded, setUnitsNeeded] = useState(2);
  const [urgency, setUrgency] = useState('high');
  const [useRequestLocationOverride, setUseRequestLocationOverride] = useState(false);
  const [requestCoordinates, setRequestCoordinates] = useState({ latitude: '', longitude: '' });
  const [createLoading, setCreateLoading] = useState(false);
  const [createSuccess, setCreateSuccess] = useState('');
  const [createError, setCreateError] = useState('');

  // AI Matches modal state
  const [activeMatches, setActiveMatches] = useState(null);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  useEffect(() => {
    loadProfile();
    loadRequests();
  }, []);

  async function loadProfile() {
    setProfileLoading(true);
    try {
      const data = await getHospitalProfile();
      setProfile(data);
      setProfileForm({
        name: data.name || '',
        address: data.address || '',
        phone: data.phone || '',
        latitude: data.latitude == null ? '' : String(data.latitude),
        longitude: data.longitude == null ? '' : String(data.longitude),
      });
    } catch {
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }

  async function loadRequests() {
    setRequestsLoading(true);
    setRequestError('');
    try {
      const data = await getMyRequests();
      setRequests(data);
    } catch (err) {
      setRequestError(err.message || 'Failed to retrieve requests from server');
    } finally {
      setRequestsLoading(false);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileMessage('');
    setProfileError('');
    const hasLatitude = profileForm.latitude.trim() !== '';
    const hasLongitude = profileForm.longitude.trim() !== '';
    if (hasLatitude !== hasLongitude) {
      setProfileError('Enter both coordinates, or leave both blank.');
      return;
    }

    const latitudeValue = hasLatitude ? Number(profileForm.latitude) : null;
    const longitudeValue = hasLongitude ? Number(profileForm.longitude) : null;
    if (hasLatitude && (!Number.isFinite(latitudeValue) || latitudeValue < -90 || latitudeValue > 90)) {
      setProfileError('Latitude must be between -90 and 90.');
      return;
    }
    if (hasLongitude && (!Number.isFinite(longitudeValue) || longitudeValue < -180 || longitudeValue > 180)) {
      setProfileError('Longitude must be between -180 and 180.');
      return;
    }

    try {
      const payload = {
        ...profileForm,
        latitude: latitudeValue,
        longitude: longitudeValue,
      };
      let saved;
      if (!profile) {
        saved = await createHospitalProfile(payload);
      } else {
        saved = await updateHospitalProfile(payload);
      }
      setProfile(saved);
      setProfileForm({
        name: saved.name || '',
        address: saved.address || '',
        phone: saved.phone || '',
        latitude: saved.latitude == null ? '' : String(saved.latitude),
        longitude: saved.longitude == null ? '' : String(saved.longitude),
      });
      setIsEditingProfile(false);
      setProfileMessage('Hospital profile updated successfully.');
      setTimeout(() => setProfileMessage(''), 3500);
    } catch (err) {
      setProfileError(`Profile update failed: ${err.message}`);
    }
  }

  function handleUseCurrentLocation() {
    setProfileError('');
    setProfileMessage('');

    if (!window.isSecureContext) {
      setProfileError('Location access requires HTTPS or localhost.');
      return;
    }
    if (!navigator.geolocation) {
      setProfileError('Location access is not available in this browser.');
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
          ? 'Location permission was denied. Allow access in your browser settings.'
          : locationError.code === 3
            ? 'Location request timed out. Check device location services and try again.'
            : 'Could not determine your location. Check device location services and try again.';
        setProfileError(message);
        setLocating(false);
      },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 30000 }
    );
  }

  function toggleRequestLocationOverride() {
    if (!useRequestLocationOverride) {
      setRequestCoordinates({
        latitude: profile?.latitude == null ? '' : String(profile.latitude),
        longitude: profile?.longitude == null ? '' : String(profile.longitude),
      });
    }
    setUseRequestLocationOverride((enabled) => !enabled);
  }

  async function handleCreateRequest(e) {
    e.preventDefault();
    if (!profile) {
      alert('Please set up your hospital profile first before broadcasting requests.');
      setIsEditingProfile(true);
      return;
    }

    const requestLocation = useRequestLocationOverride
      ? requestCoordinates
      : { latitude: profile.latitude, longitude: profile.longitude };
    const latitudeText = requestLocation.latitude == null ? '' : String(requestLocation.latitude).trim();
    const longitudeText = requestLocation.longitude == null ? '' : String(requestLocation.longitude).trim();
    if ((latitudeText === '') !== (longitudeText === '')) {
      setCreateError('Enter both coordinates for this request, or leave both blank.');
      return;
    }

    const latitudeValue = latitudeText === '' ? null : Number(latitudeText);
    const longitudeValue = longitudeText === '' ? null : Number(longitudeText);
    if (latitudeValue !== null
      && (!Number.isFinite(latitudeValue) || latitudeValue < -90 || latitudeValue > 90)) {
      setCreateError('Latitude must be between -90 and 90.');
      return;
    }
    if (longitudeValue !== null
      && (!Number.isFinite(longitudeValue) || longitudeValue < -180 || longitudeValue > 180)) {
      setCreateError('Longitude must be between -180 and 180.');
      return;
    }

    setCreateLoading(true);
    setCreateError('');
    setCreateSuccess('');

    try {
      const payload = {
        blood_group: bloodGroup,
        units_needed: parseInt(unitsNeeded, 10),
        urgency,
      };
      if (latitudeValue !== null && longitudeValue !== null) {
        payload.latitude = latitudeValue;
        payload.longitude = longitudeValue;
      }

      await createBloodRequest(payload);
      setCreateSuccess(`Emergency broadcast for ${unitsNeeded} units of ${bloodGroup} initiated.`);
      loadRequests();
      setTimeout(() => setCreateSuccess(''), 4500);
    } catch (err) {
      setCreateError(err.message || 'Request creation failed.');
    } finally {
      setCreateLoading(false);
    }
  }

  async function handleStatusChange(requestId, newStatus) {
    if (newStatus === 'cancelled') {
      const confirmed = window.confirm('Are you sure you want to cancel this emergency request?');
      if (!confirmed) return;
    }

    try {
      await updateRequestStatus(requestId, newStatus);
      loadRequests();
    } catch (err) {
      alert(`Status transition failed: ${err.message}`);
    }
  }

  async function handleViewMatches(req) {
    setSelectedRequest(req);
    setMatchesLoading(true);
    setActiveMatches(null);
    try {
      const matches = await getRequestMatches(req.id);
      setActiveMatches(matches);
    } catch (err) {
      alert(`Unable to calculate matches: ${err.message}`);
    } finally {
      setMatchesLoading(false);
    }
  }

  // Filtered requests
  const filteredRequests = requests.filter((r) => {
    if (statusFilter === 'all') return true;
    return r.status === statusFilter;
  });

  // Calculate high level metrics
  const activeCount = requests.filter((r) => r.status === 'open' || r.status === 'matched').length;
  const criticalCount = requests.filter((r) => (r.status === 'open' || r.status === 'matched') && r.urgency === 'critical').length;
  const completedCount = requests.filter((r) => r.status === 'completed').length;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'open':
        return { label: 'Open / Dispatching', bg: '#fef3c7', text: '#92400e', border: '#fde68a' };
      case 'matched':
        return { label: 'Donor Matched', bg: '#dbeafe', text: '#1e40af', border: '#bfdbfe' };
      case 'completed':
        return { label: 'Fulfilled', bg: '#dcfce7', text: '#166534', border: '#bbf7d0' };
      case 'cancelled':
        return { label: 'Cancelled', bg: '#fee2e2', text: '#991b1b', border: '#fecaca' };
      default:
        return { label: status, bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' };
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: '3rem' }}>
      {/* Executive Top Navigation */}
      <nav style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0.85rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #b91c1c, #991b1b)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(185,28,28,0.25)' }}>
              <BloodDropIcon size={20} color="#ffffff" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: 800, fontSize: '1.2rem', color: '#0f172a', letterSpacing: '-0.02em' }}>
                  SmartBlood <span style={{ color: '#b91c1c' }}>AI</span>
                </span>
                <span style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.68rem', fontWeight: 700, padding: '2px 6px', color: '#475569', textTransform: 'uppercase' }}>
                  Hospital Console
                </span>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }}></span>
                System Operational · Node Connected
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ textAlign: 'right', display: 'none', md: 'block' }}>
              <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#1e293b' }}>
                {profile?.name || user?.email}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                {profile ? 'Verified Healthcare Provider' : 'Profile Incomplete'}
              </div>
            </div>

            <button
              onClick={onLogout}
              style={{ padding: '0.55rem 1rem', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '8px', color: '#334155', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer', transition: 'all 0.15s ease' }}
              onMouseOver={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#f1f5f9'; }}
              onMouseOut={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.background = '#f8fafc'; }}
            >
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      <main style={{ maxWidth: '1240px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Executive Metrics Overview */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Active Broadcasts</span>
              <HeartPulseIcon size={16} color="#b91c1c" />
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', margin: '0.35rem 0' }}>
              {activeCount}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
              Open requests broadcasting in regional grid
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Critical Urgency</span>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#dc2626', boxShadow: '0 0 8px #dc2626' }}></span>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#dc2626', margin: '0.35rem 0' }}>
              {criticalCount}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
              Immediate intervention required
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Fulfilled Lifesaves</span>
              <CheckCircleIcon size={16} color="#166534" />
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#166534', margin: '0.35rem 0' }}>
              {completedCount}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
              Completed hospital blood handoffs
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4f46e5', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>AI Matching Engine</span>
              <SparklesIcon size={16} color="#4f46e5" />
            </div>
            <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0.65rem 0 0.45rem' }}>
              5-Factor Model
            </div>
            <div style={{ fontSize: '0.78rem', color: '#4f46e5', fontWeight: 600 }}>
              Compatibility · Haversine · Interval
            </div>
          </div>
        </section>

        {/* Hospital Profile Banner / Card */}
        <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem 1.5rem', marginBottom: '1.75rem', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: profile && !isEditingProfile ? 0 : '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#fee2e2', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HospitalIcon size={18} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                  Institution Profile
                </h3>
                {profile && !isEditingProfile && (
                  <div style={{ fontSize: '0.85rem', color: '#64748b', display: 'flex', gap: '16px', marginTop: '2px', flexWrap: 'wrap' }}>
                    <span><strong>{profile.name}</strong></span>
                    <span>📍 {profile.address || 'Address unlisted'}</span>
                    <span>📞 {profile.phone || 'Phone unlisted'}</span>
                    <span>Location {profile.latitude != null && profile.longitude != null ? 'saved' : 'not set'}</span>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => setIsEditingProfile(!isEditingProfile)}
              style={{ background: 'none', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '0.4rem 0.85rem', fontSize: '0.825rem', fontWeight: 600, color: '#334155', cursor: 'pointer' }}
            >
              {isEditingProfile ? 'Close Edit' : profile ? 'Edit Profile' : 'Complete Profile Setup'}
            </button>
          </div>

          {profileMessage && (
            <div style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', padding: '0.65rem 1rem', borderRadius: '8px', fontSize: '0.85rem', margin: '0.75rem 0' }}>
              ✓ {profileMessage}
            </div>
          )}
          {profileError && (
            <div role="alert" style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '0.65rem 1rem', borderRadius: '8px', fontSize: '0.85rem', margin: '0.75rem 0' }}>
              {profileError}
            </div>
          )}

          {(!profile || isEditingProfile) && !profileLoading && (
            <form onSubmit={handleSaveProfile} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem', alignItems: 'flex-end' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>Hospital Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. National Hospital of Sri Lanka"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  style={{ width: '100%', height: '40px', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>Address</label>
                <input
                  type="text"
                  placeholder="Regent St, Colombo 01000"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  style={{ width: '100%', height: '40px', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>Emergency Dispatch Contact</label>
                <input
                  type="text"
                  placeholder="+94 11 269 1111"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  style={{ width: '100%', height: '40px', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>
                  Hospital location
                </label>
                <div style={{ color: '#64748b', fontSize: '0.8rem', lineHeight: 1.5 }}>
                  {profileForm.latitude && profileForm.longitude
                    ? 'Location selected. New requests will use it by default.'
                    : 'Optional. Set your location so donors can be matched by distance.'}
                  {' '}Exact coordinates stay hidden unless you choose manual entry.
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
                  <button
                    type="button"
                    disabled={locating}
                    onClick={handleUseCurrentLocation}
                    style={{ height: '38px', padding: '0 0.85rem', background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem', cursor: locating ? 'wait' : 'pointer' }}
                  >
                    {locating ? 'Finding location…' : 'Use my current location'}
                  </button>
                  <button
                    type="button"
                    aria-expanded={showManualCoordinates}
                    onClick={() => setShowManualCoordinates((visible) => !visible)}
                    style={{ height: '38px', padding: '0 0.25rem', background: 'none', color: '#475569', border: 'none', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    {showManualCoordinates ? 'Hide manual coordinates' : 'Enter coordinates manually'}
                  </button>
                </div>
                {showManualCoordinates && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginTop: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>Latitude</label>
                      <input
                        type="number"
                        step="any"
                        value={profileForm.latitude}
                        onChange={(e) => setProfileForm({ ...profileForm, latitude: e.target.value })}
                        style={{ width: '100%', height: '40px', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' }}>Longitude</label>
                      <input
                        type="number"
                        step="any"
                        value={profileForm.longitude}
                        onChange={(e) => setProfileForm({ ...profileForm, longitude: e.target.value })}
                        style={{ width: '100%', height: '40px', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>
                )}
              </div>
              <button
                type="submit"
                style={{ height: '40px', padding: '0 1.25rem', background: '#b91c1c', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer' }}
              >
                {profile ? 'Save Profile' : 'Create Hospital Profile'}
              </button>
            </form>
          )}
        </section>

        {/* Main Content Layout: Create Form + Requests List */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 380px) 1fr', gap: '2rem', alignItems: 'start' }}>
          {/* Create Request Column */}
          <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.75rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.03)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.25rem' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#fee2e2', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <BloodDropIcon size={20} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  Broadcast Request
                </h2>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
                  Dispatch emergency alert to regional donors
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateRequest}>
              {/* Blood Group Selector Pills */}
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, color: '#334155', marginBottom: '0.5rem' }}>
                  Required Blood Group
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                  {BLOOD_GROUPS.map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setBloodGroup(bg)}
                      style={{
                        padding: '0.6rem 0',
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        borderRadius: '8px',
                        border: bloodGroup === bg ? '2px solid #b91c1c' : '1.5px solid #e2e8f0',
                        background: bloodGroup === bg ? '#fef2f2' : '#ffffff',
                        color: bloodGroup === bg ? '#b91c1c' : '#334155',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </div>

              {/* Units Needed */}
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Units Required (Pints)
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setUnitsNeeded(Math.max(1, unitsNeeded - 1))}
                    style={{ width: '40px', height: '40px', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#f8fafc', fontWeight: 800, fontSize: '1.1rem', cursor: 'pointer' }}
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={unitsNeeded}
                    onChange={(e) => setUnitsNeeded(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    style={{ flex: 1, height: '40px', textAlign: 'center', fontWeight: 800, fontSize: '1.1rem', border: '1.5px solid #cbd5e1', borderRadius: '8px', outline: 'none' }}
                  />
                  <button
                    type="button"
                    onClick={() => setUnitsNeeded(unitsNeeded + 1)}
                    style={{ width: '40px', height: '40px', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#f8fafc', fontWeight: 800, fontSize: '1.1rem', cursor: 'pointer' }}
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Urgency Radio Grid */}
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Clinical Urgency Level
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  {URGENCY_LEVELS.map((u) => (
                    <button
                      key={u.value}
                      type="button"
                      onClick={() => setUrgency(u.value)}
                      style={{
                        padding: '0.65rem 0.75rem',
                        textAlign: 'left',
                        borderRadius: '8px',
                        border: urgency === u.value ? `2px solid ${u.color}` : '1.5px solid #e2e8f0',
                        background: urgency === u.value ? u.bg : '#ffffff',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ fontWeight: 800, fontSize: '0.85rem', color: u.color }}>{u.label}</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{u.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Geolocation Details */}
              <div style={{ marginBottom: '1.5rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPinIcon size={14} color="#64748b" /> Request location
                  </span>
                  <button
                    type="button"
                    onClick={toggleRequestLocationOverride}
                    style={{ background: 'none', border: 'none', color: '#4f46e5', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', padding: 0, textAlign: 'right' }}
                  >
                    {useRequestLocationOverride ? 'Use hospital profile location' : 'Set a different location'}
                  </button>
                </div>
                <div style={{ color: '#64748b', fontSize: '0.78rem', lineHeight: 1.5, marginTop: '0.4rem' }}>
                  {useRequestLocationOverride
                    ? 'This request will use the optional coordinates below.'
                    : profile?.latitude != null && profile?.longitude != null
                      ? 'New requests use your saved hospital location.'
                      : 'No hospital location saved. Requests can still be sent without distance matching.'}
                </div>
                {useRequestLocationOverride && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginTop: '0.6rem' }}>
                    <input
                      aria-label="Request latitude"
                      type="number"
                      step="any"
                      placeholder="Latitude"
                      value={requestCoordinates.latitude}
                      onChange={(e) => setRequestCoordinates({ ...requestCoordinates, latitude: e.target.value })}
                      style={{ width: '100%', height: '34px', padding: '0 0.5rem', fontSize: '0.825rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#ffffff', boxSizing: 'border-box' }}
                    />
                    <input
                      aria-label="Request longitude"
                      type="number"
                      step="any"
                      placeholder="Longitude"
                      value={requestCoordinates.longitude}
                      onChange={(e) => setRequestCoordinates({ ...requestCoordinates, longitude: e.target.value })}
                      style={{ width: '100%', height: '34px', padding: '0 0.5rem', fontSize: '0.825rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#ffffff', boxSizing: 'border-box' }}
                    />
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={createLoading}
                className="btn-primary"
              >
                {createLoading ? (
                  <>
                    <span className="spinner"></span>
                    <span>Broadcasting Alert…</span>
                  </>
                ) : (
                  <>
                    <span>Dispatch Blood Request</span>
                    <ArrowRightIcon size={16} />
                  </>
                )}
              </button>
            </form>

            {createSuccess && (
              <div style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircleIcon size={16} color="#065f46" />
                <span>{createSuccess}</span>
              </div>
            )}

            {createError && (
              <div style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangleIcon size={16} color="#991b1b" />
                <span>{createError}</span>
              </div>
            )}
          </section>

          {/* Requests Pipeline & Table Column */}
          <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.75rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.03)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                  Active Request Pipeline
                </h2>
                <p style={{ margin: 0, fontSize: '0.825rem', color: '#64748b' }}>
                  Manage hospital broadcasts, track lifecycle, and evaluate AI donor matches
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* Filter Pills */}
                <div style={{ display: 'flex', background: '#f1f5f9', padding: '3px', borderRadius: '8px' }}>
                  {['all', 'open', 'matched', 'completed'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setStatusFilter(f)}
                      style={{
                        padding: '4px 10px',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'capitalize',
                        background: statusFilter === f ? '#ffffff' : 'transparent',
                        color: statusFilter === f ? '#0f172a' : '#64748b',
                        boxShadow: statusFilter === f ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        cursor: 'pointer',
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <button
                  onClick={loadRequests}
                  disabled={requestsLoading}
                  style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}
                  title="Refresh Pipeline"
                >
                  <RefreshCwIcon size={14} />
                  <span>{requestsLoading ? 'Syncing…' : 'Sync'}</span>
                </button>
              </div>
            </div>

            {requestError && (
              <div style={{ background: '#fef2f2', color: '#991b1b', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem' }}>
                ⚠ {requestError}
              </div>
            )}

            {filteredRequests.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 1.5rem', background: '#f8fafc', borderRadius: '12px', border: '1.5px dashed #cbd5e1' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fee2e2', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                  <BloodDropIcon size={24} />
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e293b' }}>
                  No blood requests match this filter
                </div>
                <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>
                  Use the broadcast panel on the left to initiate emergency requests.
                </div>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1.5px solid #e2e8f0', color: '#475569' }}>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Req ID</th>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Blood Type</th>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Volume</th>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Urgency</th>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Status</th>
                      <th style={{ padding: '0.75rem 0.5rem' }}>Created</th>
                      <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRequests.map((req) => {
                      const statusStyle = getStatusBadge(req.status);
                      const urgencyMatch = URGENCY_LEVELS.find((u) => u.value === req.urgency) || URGENCY_LEVELS[0];

                      return (
                        <tr key={req.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s ease' }}>
                          <td style={{ padding: '0.85rem 0.5rem', fontWeight: 800, color: '#64748b' }}>
                            #{req.id}
                          </td>
                          <td style={{ padding: '0.85rem 0.5rem' }}>
                            <span style={{ fontWeight: 800, color: '#b91c1c', fontSize: '1.05rem' }}>
                              {req.blood_group}
                            </span>
                          </td>
                          <td style={{ padding: '0.85rem 0.5rem', fontWeight: 600 }}>
                            {req.units_needed} {req.units_needed === 1 ? 'pint' : 'pints'}
                          </td>
                          <td style={{ padding: '0.85rem 0.5rem' }}>
                            <span style={{ background: urgencyMatch.bg, color: urgencyMatch.color, padding: '3px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, textTransform: 'capitalize' }}>
                              {req.urgency}
                            </span>
                          </td>
                          <td style={{ padding: '0.85rem 0.5rem' }}>
                            <span style={{ background: statusStyle.bg, color: statusStyle.text, border: `1px solid ${statusStyle.border}`, padding: '3px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
                              {statusStyle.label}
                            </span>
                          </td>
                          <td style={{ padding: '0.85rem 0.5rem', color: '#64748b', fontSize: '0.78rem' }}>
                            {req.created_at ? new Date(req.created_at).toLocaleDateString() : '—'}
                          </td>
                          <td style={{ padding: '0.85rem 0.5rem', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                              {/* AI Matching Button */}
                              <button
                                onClick={() => handleViewMatches(req)}
                                style={{
                                  background: 'linear-gradient(135deg, #eef2ff, #e0e7ff)',
                                  border: '1px solid #c7d2fe',
                                  color: '#4338ca',
                                  padding: '5px 9px',
                                  borderRadius: '6px',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                }}
                                title="Run 5-factor AI matching engine"
                              >
                                <SparklesIcon size={14} color="#4338ca" />
                                <span>AI Matches</span>
                              </button>

                              {/* Status Transition Actions */}
                              {req.status === 'open' && (
                                <button
                                  onClick={() => handleStatusChange(req.id, 'cancelled')}
                                  style={{ background: '#ffffff', border: '1px solid #fecdd3', color: '#be123c', padding: '5px 9px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                                >
                                  Cancel
                                </button>
                              )}

                              {req.status === 'matched' && (
                                <>
                                  <button
                                    onClick={() => handleStatusChange(req.id, 'completed')}
                                    style={{ background: '#10b981', border: 'none', color: '#ffffff', padding: '5px 9px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                                  >
                                    Mark Complete
                                  </button>
                                  <button
                                    onClick={() => handleStatusChange(req.id, 'cancelled')}
                                    style={{ background: '#ffffff', border: '1px solid #fecdd3', color: '#be123c', padding: '5px 9px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* AI Donor Matching & Recommendations Modal */}
        {selectedRequest && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
            <div style={{ background: '#ffffff', width: '100%', maxWidth: '720px', borderRadius: '16px', maxHeight: '85vh', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
              {/* Modal Header */}
              <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #e2e8f0', background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #4f46e5, #4338ca)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <SparklesIcon size={18} color="#ffffff" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                      AI Donor Match Scoring
                    </h3>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      Request #{selectedRequest.id} · Target: <strong style={{ color: '#b91c1c' }}>{selectedRequest.blood_group}</strong> ({selectedRequest.units_needed} units, {selectedRequest.urgency} urgency)
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => { setSelectedRequest(null); setActiveMatches(null); }}
                  style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px' }}
                >
                  <XIcon size={20} />
                </button>
              </div>

              {/* Modal Body */}
              <div style={{ padding: '1.5rem', overflowY: 'auto' }}>
                {/* 5-Factor Algorithm Insight Banner */}
                <div style={{ background: '#eef2ff', border: '1px solid #c7d2fe', borderRadius: '10px', padding: '0.85rem 1rem', marginBottom: '1.25rem', fontSize: '0.825rem', color: '#312e81', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <HeartPulseIcon size={20} color="#4338ca" style={{ flexShrink: 0 }} />
                  <div>
                    <strong>Intelligent 5-Factor Ranking:</strong> Donors evaluated on <strong>RBC Compatibility (30pts)</strong>, <strong>Haversine Geo Distance (25pts)</strong>, <strong>Urgency Bias (20pts)</strong>, <strong>Donation Interval (15pts)</strong>, and <strong>Availability (10pts)</strong>.
                  </div>
                </div>

                {matchesLoading ? (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <div className="spinner" style={{ margin: '0 auto 1rem', borderTopColor: '#4f46e5' }}></div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#1e293b' }}>
                      Running Proximity & Compatibility Analysis…
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                      Querying regional blood registry and calculating spatial decay scores.
                    </div>
                  </div>
                ) : !activeMatches || activeMatches.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                    <div style={{ fontSize: '1rem', fontWeight: 700, color: '#334155' }}>
                      No compatible donors currently available in vicinity
                    </div>
                    <div style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '6px' }}>
                      Donors may be in their 56-day post-donation recovery window or beyond current dispatch radius.
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '0.75rem', letterSpacing: '0.04em' }}>
                      Ranked Eligible Donors ({activeMatches.length} Matches Found)
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {activeMatches.map((donor, idx) => {
                        const score = donor.match_score ?? donor.score ?? 0;
                        const isHighRank = score >= 70;

                        return (
                          <div
                            key={donor.donor_id || idx}
                            style={{
                              background: '#ffffff',
                              border: isHighRank ? '1.5px solid #a5b4fc' : '1px solid #e2e8f0',
                              borderRadius: '12px',
                              padding: '1rem 1.25rem',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
                              flexWrap: 'wrap',
                              gap: '12px',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                              <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#fee2e2', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.05rem' }}>
                                {donor.blood_group}
                              </div>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span>{donor.name || `Donor #${donor.donor_id}`}</span>
                                  {idx === 0 && (
                                    <span style={{ background: '#dcfce7', color: '#166534', fontSize: '0.68rem', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>
                                      ★ Best Match
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: '0.78rem', color: '#64748b', display: 'flex', gap: '12px', marginTop: '3px' }}>
                                  <span>📍 {donor.distance_km != null ? `${donor.distance_km} km away` : 'Within radius'}</span>
                                  <span>📞 {donor.phone || 'Contact on accept'}</span>
                                </div>
                              </div>
                            </div>

                            {/* Score & Dispatch Action */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: isHighRank ? '#4338ca' : '#0f172a', fontFamily: 'var(--font-mono)' }}>
                                  {score}<span style={{ fontSize: '0.75rem', color: '#64748b' }}>/100</span>
                                </div>
                                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: isHighRank ? '#4f46e5' : '#64748b', textTransform: 'uppercase' }}>
                                  Match Confidence
                                </div>
                              </div>

                              {donor.phone && (
                                <a
                                  href={`tel:${donor.phone}`}
                                  style={{ padding: '0.5rem 0.85rem', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#0f172a', fontWeight: 700, fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                                >
                                  <PhoneIcon size={14} color="#0f172a" />
                                  <span>Contact</span>
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default HospitalDashboard;
