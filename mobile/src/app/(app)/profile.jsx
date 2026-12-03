import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link } from 'expo-router';
import * as Location from 'expo-location';
import { useAuth } from '../../context/AuthContext';
import { createDonorProfile, getDonorProfile, updateDonorProfile } from '../../services/donor';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const EMPTY_FORM = {
  name: '',
  phone: '',
  blood_group: 'O+',
  latitude: '',
  longitude: '',
  last_donation_date: '',
};

function profileToForm(profile) {
  return {
    name: profile.name || '',
    phone: profile.phone || '',
    blood_group: profile.blood_group || 'O+',
    latitude: profile.latitude == null ? '' : String(profile.latitude),
    longitude: profile.longitude == null ? '' : String(profile.longitude),
    last_donation_date: profile.last_donation_date
      ? String(profile.last_donation_date).slice(0, 10)
      : '',
  };
}

function validateForm(form) {
  if (!form.name.trim()) return 'Enter your name.';

  const hasLatitude = form.latitude.trim() !== '';
  const hasLongitude = form.longitude.trim() !== '';
  if (hasLatitude !== hasLongitude) return 'Enter both coordinates, or leave both blank.';

  if (hasLatitude) {
    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      return 'Latitude must be between -90 and 90.';
    }
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      return 'Longitude must be between -180 and 180.';
    }
  }

  if (form.last_donation_date) {
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    const date = new Date(`${form.last_donation_date}T00:00:00Z`);
    if (!datePattern.test(form.last_donation_date) || Number.isNaN(date.getTime())
      || date.toISOString().slice(0, 10) !== form.last_donation_date) {
      return 'Enter the last donation date as YYYY-MM-DD.';
    }
    if (date > new Date()) return 'Last donation date cannot be in the future.';
  }

  return '';
}

function buildPayload(form, includeLastDonationDate) {
  const payload = {
    name: form.name.trim(),
    phone: form.phone.trim(),
    blood_group: form.blood_group,
  };

  if (form.latitude.trim() && form.longitude.trim()) {
    payload.latitude = Number(form.latitude);
    payload.longitude = Number(form.longitude);
  }
  if (includeLastDonationDate && form.last_donation_date) {
    payload.last_donation_date = form.last_donation_date;
  }
  return payload;
}

export default function DonorProfileScreen() {
  const { session } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [locating, setLocating] = useState(false);
  const [showManualCoordinates, setShowManualCoordinates] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [notice, setNotice] = useState('');
  const hasLocation = form.latitude.trim() !== '' && form.longitude.trim() !== '';

  useEffect(() => {
    let active = true;
    getDonorProfile(session.token)
      .then((currentProfile) => {
        if (!active) return;
        setProfile(currentProfile);
        setForm(currentProfile ? profileToForm(currentProfile) : EMPTY_FORM);
      })
      .catch((loadError) => {
        if (active) {
          setLoadError(loadError instanceof Error ? loadError.message : 'Could not load donor profile.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [session.token, loadAttempt]);

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleUseCurrentLocation() {
    setLocating(true);
    setError('');
    setNotice('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setError('Location permission was denied. You can enter coordinates manually.');
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});
      setForm((current) => ({
        ...current,
        latitude: currentLocation.coords.latitude.toFixed(6),
        longitude: currentLocation.coords.longitude.toFixed(6),
      }));
      setNotice('Current location added. Save changes to update your profile.');
    } catch (locationError) {
      setError(locationError instanceof Error
        ? `Could not get your location: ${locationError.message}`
        : 'Could not get your location. You can enter coordinates manually.');
    } finally {
      setLocating(false);
    }
  }

  async function handleSave() {
    const validationError = validateForm(form);
    if (validationError) {
      setError(validationError);
      setNotice('');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = buildPayload(form, Boolean(profile));
      const savedProfile = profile
        ? await updateDonorProfile(session.token, payload)
        : await createDonorProfile(session.token, payload);
      setProfile(savedProfile);
      setForm(profileToForm(savedProfile));
      setNotice('Profile saved.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAvailabilityChange(available) {
    setToggling(true);
    setError('');
    setNotice('');
    try {
      const savedProfile = await updateDonorProfile(session.token, { available });
      setProfile(savedProfile);
      setNotice(available ? 'You are marked available to donate.' : 'You are marked unavailable.');
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : 'Could not update availability.');
    } finally {
      setToggling(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#b91c1c" size="large" />
        <Text style={styles.loadingText}>Loading your donor profile…</Text>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.centered}>
        <Text accessibilityRole="alert" style={styles.error}>{loadError}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setLoadError('');
            setLoading(true);
            setLoadAttempt((attempt) => attempt + 1);
          }}
          style={styles.retryButton}
        >
          <Text style={styles.saveButtonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Link href="/(app)" style={styles.backLink}>‹ Home</Link>
        <Text style={styles.eyebrow}>DONOR ACCOUNT</Text>
        <Text style={styles.title}>Your profile</Text>
        <Text style={styles.subtitle}>Keep your donor details and availability up to date.</Text>
      </View>

      {profile && (
        <View style={styles.availabilityCard}>
          <View style={styles.availabilityCopy}>
            <Text style={styles.fieldLabel}>Available to donate</Text>
            <Text style={styles.helpText}>
              {profile.available ? 'Hospitals can match you with requests.' : 'You will not be included in matches.'}
            </Text>
          </View>
          <Switch
            accessibilityLabel="Available to donate"
            disabled={toggling}
            onValueChange={handleAvailabilityChange}
            thumbColor="#ffffff"
            trackColor={{ false: '#cbd5e1', true: '#16a34a' }}
            value={Boolean(profile.available)}
          />
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{profile ? 'Donor details' : 'Set up your donor profile'}</Text>
        {!profile && <Text style={styles.helpText}>Add the information hospitals need to find a compatible donor.</Text>}

        <Text style={styles.fieldLabel}>Full name *</Text>
        <TextInput
          autoCapitalize="words"
          onChangeText={(value) => updateForm('name', value)}
          placeholder="Your name"
          placeholderTextColor="#94a3b8"
          style={styles.input}
          value={form.name}
        />

        <Text style={styles.fieldLabel}>Phone</Text>
        <TextInput
          autoComplete="tel"
          keyboardType="phone-pad"
          onChangeText={(value) => updateForm('phone', value)}
          placeholder="Phone number"
          placeholderTextColor="#94a3b8"
          style={styles.input}
          value={form.phone}
        />

        <Text style={styles.fieldLabel}>Blood group *</Text>
        <View style={styles.bloodGroups}>
          {BLOOD_GROUPS.map((group) => (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ selected: form.blood_group === group }}
              key={group}
              onPress={() => updateForm('blood_group', group)}
              style={[styles.bloodGroup, form.blood_group === group && styles.bloodGroupSelected]}
            >
              <Text style={[styles.bloodGroupText, form.blood_group === group && styles.bloodGroupTextSelected]}>
                {group}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.fieldLabel}>Location for nearby matching</Text>
        <Text style={styles.helpText}>
          {hasLocation ? 'Location selected for nearby matching.' : 'Optional. Add your location to help rank nearby requests.'}
          {' '}Exact coordinates stay hidden unless you choose manual entry.
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={locating}
          onPress={handleUseCurrentLocation}
          style={({ pressed }) => [styles.locationButton, (pressed || locating) && styles.locationButtonPressed]}
        >
          {locating
            ? <ActivityIndicator color="#b91c1c" />
            : <Text style={styles.locationButtonText}>
              {hasLocation ? 'Update my current location' : 'Use my current location'}
            </Text>}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showManualCoordinates }}
          onPress={() => setShowManualCoordinates((visible) => !visible)}
          style={styles.manualLocationButton}
        >
          <Text style={styles.manualLocationButtonText}>
            {showManualCoordinates ? 'Hide manual coordinates' : 'Enter coordinates manually'}
          </Text>
        </Pressable>
        {showManualCoordinates && (
          <View style={styles.coordinateRow}>
            <TextInput
              accessibilityLabel="Latitude"
              keyboardType="decimal-pad"
              onChangeText={(value) => updateForm('latitude', value)}
              placeholder="Latitude"
              placeholderTextColor="#94a3b8"
              style={[styles.input, styles.coordinateInput]}
              value={form.latitude}
            />
            <TextInput
              accessibilityLabel="Longitude"
              keyboardType="decimal-pad"
              onChangeText={(value) => updateForm('longitude', value)}
              placeholder="Longitude"
              placeholderTextColor="#94a3b8"
              style={[styles.input, styles.coordinateInput]}
              value={form.longitude}
            />
          </View>
        )}

        <Text style={styles.fieldLabel}>Last donation date</Text>
        <Text style={styles.helpText}>
          {profile?.last_donation_date
            ? `Recorded: ${String(profile.last_donation_date).slice(0, 10)}`
            : 'No donation date recorded.'}
        </Text>
        <TextInput
          editable={Boolean(profile)}
          onChangeText={(value) => updateForm('last_donation_date', value)}
          placeholder={profile ? 'YYYY-MM-DD' : 'Save your profile first'}
          placeholderTextColor="#94a3b8"
          style={[styles.input, !profile && styles.disabledInput]}
          value={profile ? form.last_donation_date : ''}
        />
        {!profile && <Text style={styles.helpText}>You can add this after creating your profile.</Text>}

        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {!!notice && <Text accessibilityRole="status" style={styles.notice}>{notice}</Text>}

        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={handleSave}
          style={({ pressed }) => [styles.saveButton, (pressed || saving) && styles.saveButtonPressed]}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveButtonText}>{profile ? 'Save changes' : 'Create profile'}</Text>}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#f8fafc', flexGrow: 1, padding: 20, paddingBottom: 40 },
  centered: { alignItems: 'center', backgroundColor: '#f8fafc', flex: 1, justifyContent: 'center', padding: 24 },
  loadingText: { color: '#64748b', fontSize: 14, marginTop: 12 },
  header: { alignSelf: 'center', maxWidth: 520, width: '100%' },
  backLink: { color: '#b91c1c', fontSize: 14, fontWeight: '700', marginBottom: 22 },
  eyebrow: { color: '#b91c1c', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: '#0f172a', fontSize: 29, fontWeight: '800', marginTop: 6 },
  subtitle: { color: '#64748b', fontSize: 14, lineHeight: 21, marginTop: 6 },
  availabilityCard: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#fff',
    borderColor: '#e2e8f0',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 22,
    maxWidth: 520,
    padding: 16,
    width: '100%',
  },
  availabilityCopy: { flex: 1, paddingRight: 12 },
  card: {
    alignSelf: 'center',
    backgroundColor: '#fff',
    borderColor: '#e2e8f0',
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 18,
    maxWidth: 520,
    padding: 20,
    width: '100%',
  },
  sectionTitle: { color: '#0f172a', fontSize: 18, fontWeight: '800', marginBottom: 5 },
  fieldLabel: { color: '#334155', fontSize: 13, fontWeight: '700', marginBottom: 7, marginTop: 17 },
  helpText: { color: '#64748b', fontSize: 12, lineHeight: 18 },
  input: {
    backgroundColor: '#fff',
    borderColor: '#cbd5e1',
    borderRadius: 9,
    borderWidth: 1,
    color: '#0f172a',
    fontSize: 14,
    height: 46,
    paddingHorizontal: 12,
  },
  disabledInput: { backgroundColor: '#f1f5f9', color: '#94a3b8' },
  bloodGroups: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bloodGroup: { alignItems: 'center', borderColor: '#cbd5e1', borderRadius: 9, borderWidth: 1, minWidth: 52, paddingHorizontal: 12, paddingVertical: 9 },
  bloodGroupSelected: { backgroundColor: '#fef2f2', borderColor: '#b91c1c' },
  bloodGroupText: { color: '#475569', fontSize: 13, fontWeight: '700' },
  bloodGroupTextSelected: { color: '#b91c1c' },
  coordinateRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  coordinateInput: { flex: 1, minWidth: 0 },
  locationButton: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#fef2f2', borderColor: '#fecaca', borderRadius: 9, borderWidth: 1, justifyContent: 'center', marginTop: 12, paddingHorizontal: 13, paddingVertical: 10 },
  locationButtonPressed: { backgroundColor: '#fee2e2', opacity: 0.9 },
  locationButtonText: { color: '#b91c1c', fontSize: 13, fontWeight: '700' },
  manualLocationButton: { alignSelf: 'flex-start', marginTop: 10, paddingVertical: 4 },
  manualLocationButtonText: { color: '#475569', fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' },
  error: { backgroundColor: '#fef2f2', borderColor: '#fecaca', borderRadius: 8, borderWidth: 1, color: '#991b1b', fontSize: 13, marginTop: 16, padding: 10 },
  notice: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', borderRadius: 8, borderWidth: 1, color: '#166534', fontSize: 13, marginTop: 16, padding: 10 },
  saveButton: { alignItems: 'center', backgroundColor: '#b91c1c', borderRadius: 10, height: 48, justifyContent: 'center', marginTop: 22 },
  retryButton: { alignItems: 'center', backgroundColor: '#b91c1c', borderRadius: 10, justifyContent: 'center', marginTop: 16, paddingHorizontal: 20, paddingVertical: 13 },
  saveButtonPressed: { backgroundColor: '#991b1b', opacity: 0.9 },
  saveButtonText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
