import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Link, router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { acceptBloodRequest, getNearbyRequests } from '../../services/requests';

function formatDistance(distanceKm) {
  if (distanceKm == null) return 'Distance unavailable';
  const distance = Number(distanceKm);
  if (!Number.isFinite(distance)) return 'Distance unavailable';
  if (distance < 1) return `${Math.round(distance * 1000)} m away`;
  return `${distance.toFixed(1)} km away`;
}

function formatUrgency(urgency) {
  if (!urgency) return 'Routine';
  return `${urgency.charAt(0).toUpperCase()}${urgency.slice(1)}`;
}

export default function DonorHomeScreen() {
  const { session, signOut } = useAuth();
  const [donor, setDonor] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [acceptingId, setAcceptingId] = useState(null);

  const loadNearbyRequests = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError('');
    try {
      const result = await getNearbyRequests(session.token);
      setDonor(result.donor || null);
      setRequests(Array.isArray(result.requests) ? result.requests : []);
    } catch (requestError) {
      setLoadError(requestError instanceof Error ? requestError.message : 'Could not load nearby requests.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [session.token]);

  useFocusEffect(useCallback(() => {
    loadNearbyRequests();
  }, [loadNearbyRequests]));

  async function handleAccept(requestId) {
    setAcceptingId(requestId);
    setActionError('');
    setNotice('');
    try {
      await acceptBloodRequest(session.token, requestId);
      setRequests((current) => current.filter((request) => request.id !== requestId));
      setNotice('Request accepted. Please contact the hospital to coordinate your donation.');
      await loadNearbyRequests(true);
    } catch (acceptError) {
      setActionError(acceptError instanceof Error ? acceptError.message : 'Could not accept this request.');
    } finally {
      setAcceptingId(null);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    setActionError('');
    try {
      await signOut();
      router.replace('/login');
    } catch (signOutError) {
      setActionError(signOutError instanceof Error ? signOutError.message : 'Could not sign out.');
      setSigningOut(false);
    }
  }

  const profileMissing = loadError.toLowerCase().includes('donor profile not found');

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={(
        <RefreshControl
          onRefresh={() => loadNearbyRequests(true)}
          refreshing={refreshing}
          tintColor="#b91c1c"
        />
      )}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <View>
            <View style={styles.badge}><Text style={styles.badgeText}>DONOR HOME</Text></View>
            <Text style={styles.title}>Nearby requests</Text>
            <Text style={styles.email}>{session?.user?.email}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={signingOut}
            onPress={handleSignOut}
            style={styles.signOutButton}
          >
            {signingOut
              ? <ActivityIndicator color="#b91c1c" />
              : <Text style={styles.signOutText}>Sign out</Text>}
          </Pressable>
        </View>

        <View style={styles.profileCard}>
          <Text style={styles.note}>Keep your donor details and availability up to date.</Text>
          <Link href="/(app)/profile" style={styles.profileLink}>Manage donor profile</Link>
        </View>

        {donor && !donor.available && (
          <View style={styles.warningCard}>
            <Text style={styles.warningText}>You are marked unavailable. Turn availability on in your profile to accept requests.</Text>
          </View>
        )}

        {notice ? <Text accessibilityRole="status" style={styles.notice}>{notice}</Text> : null}
        {actionError ? <Text accessibilityRole="alert" style={styles.error}>{actionError}</Text> : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Compatible open requests</Text>
          <Text style={styles.count}>{requests.length}</Text>
        </View>

        {loading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color="#b91c1c" size="large" />
            <Text style={styles.stateText}>Finding nearby requests…</Text>
          </View>
        ) : loadError ? (
          <View style={styles.stateCard}>
            <Text accessibilityRole="alert" style={styles.error}>{loadError}</Text>
            {profileMissing && (
              <Link href="/(app)/profile" style={styles.profileLink}>Complete donor profile</Link>
            )}
            <Pressable onPress={() => loadNearbyRequests()} style={styles.retryButton}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : requests.length === 0 ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>No matching requests right now</Text>
            <Text style={styles.stateText}>Pull down to refresh. We’ll show open requests compatible with your blood group.</Text>
          </View>
        ) : (
          requests.map((request) => {
            const isOpen = request.status === 'open';
            const isAccepting = acceptingId === request.id;
            const unavailable = donor && !donor.available;
            const disabled = !isOpen || Boolean(unavailable) || acceptingId !== null;

            return (
              <View key={request.id} style={styles.requestCard}>
                <View style={styles.requestTop}>
                  <View style={styles.requestTitleBlock}>
                    <Text style={styles.hospitalName}>{request.hospital_name || 'Hospital request'}</Text>
                    <Text style={styles.hospitalAddress}>{request.hospital_address || 'Address not provided'}</Text>
                  </View>
                  <Text style={[styles.urgency, styles[`urgency_${request.urgency || 'low'}`]]}>
                    {formatUrgency(request.urgency)}
                  </Text>
                </View>

                <View style={styles.details}>
                  <View style={styles.bloodGroup}>
                    <Text style={styles.bloodGroupLabel}>Blood group</Text>
                    <Text style={styles.bloodGroupValue}>{request.blood_group}</Text>
                  </View>
                  <View style={styles.detail}>
                    <Text style={styles.detailLabel}>Units needed</Text>
                    <Text style={styles.detailValue}>{request.units_needed}</Text>
                  </View>
                  <View style={styles.detail}>
                    <Text style={styles.detailLabel}>Distance</Text>
                    <Text style={styles.detailValue}>{formatDistance(request.distance_km)}</Text>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled }}
                  disabled={disabled}
                  onPress={() => handleAccept(request.id)}
                  style={[styles.acceptButton, disabled && styles.acceptButtonDisabled]}
                >
                  {isAccepting
                    ? <ActivityIndicator color="#fff" />
                    : <Text style={styles.acceptButtonText}>
                      {!isOpen ? 'Already assigned' : unavailable ? 'Unavailable to accept' : 'Accept request'}
                    </Text>}
                </Pressable>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', backgroundColor: '#f8fafc', flexGrow: 1, padding: 20 },
  content: { maxWidth: 600, width: '100%' },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 },
  badge: { alignSelf: 'flex-start', backgroundColor: '#fef2f2', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  badgeText: { color: '#b91c1c', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  title: { color: '#0f172a', fontSize: 25, fontWeight: '800', marginTop: 12 },
  email: { color: '#64748b', fontSize: 13, marginTop: 5 },
  signOutButton: { alignItems: 'center', borderColor: '#cbd5e1', borderRadius: 9, borderWidth: 1, height: 40, justifyContent: 'center', minWidth: 76, paddingHorizontal: 10 },
  signOutText: { color: '#334155', fontSize: 13, fontWeight: '700' },
  profileCard: { backgroundColor: '#fff', borderColor: '#e2e8f0', borderRadius: 12, borderWidth: 1, marginBottom: 18, padding: 15 },
  note: { color: '#64748b', fontSize: 13, lineHeight: 19 },
  profileLink: { alignSelf: 'flex-start', color: '#b91c1c', fontSize: 13, fontWeight: '800', marginTop: 10 },
  warningCard: { backgroundColor: '#fffbeb', borderColor: '#fde68a', borderRadius: 10, borderWidth: 1, marginBottom: 14, padding: 12 },
  warningText: { color: '#92400e', fontSize: 13, lineHeight: 19 },
  notice: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', borderRadius: 9, borderWidth: 1, color: '#166534', fontSize: 13, marginBottom: 14, padding: 12 },
  error: { backgroundColor: '#fef2f2', borderColor: '#fecaca', borderRadius: 9, borderWidth: 1, color: '#991b1b', fontSize: 13, lineHeight: 19, marginBottom: 12, padding: 12 },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { color: '#0f172a', fontSize: 17, fontWeight: '800' },
  count: { backgroundColor: '#e2e8f0', borderRadius: 999, color: '#334155', fontSize: 12, fontWeight: '800', overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 4 },
  stateCard: { alignItems: 'center', backgroundColor: '#fff', borderColor: '#e2e8f0', borderRadius: 12, borderWidth: 1, padding: 22 },
  stateTitle: { color: '#0f172a', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  stateText: { color: '#64748b', fontSize: 13, lineHeight: 19, marginTop: 10, textAlign: 'center' },
  retryButton: { alignItems: 'center', backgroundColor: '#b91c1c', borderRadius: 9, marginTop: 6, paddingHorizontal: 18, paddingVertical: 10 },
  retryText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  requestCard: { backgroundColor: '#fff', borderColor: '#e2e8f0', borderRadius: 14, borderWidth: 1, marginBottom: 12, padding: 15 },
  requestTop: { alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  requestTitleBlock: { flex: 1 },
  hospitalName: { color: '#0f172a', fontSize: 15, fontWeight: '800' },
  hospitalAddress: { color: '#64748b', fontSize: 12, lineHeight: 17, marginTop: 3 },
  urgency: { borderRadius: 999, fontSize: 11, fontWeight: '800', overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 5 },
  urgency_low: { backgroundColor: '#ecfdf5', color: '#047857' },
  urgency_medium: { backgroundColor: '#fffbeb', color: '#b45309' },
  urgency_high: { backgroundColor: '#fff7ed', color: '#c2410c' },
  urgency_critical: { backgroundColor: '#fef2f2', color: '#b91c1c' },
  details: { flexDirection: 'row', gap: 10, marginTop: 15 },
  bloodGroup: { backgroundColor: '#fef2f2', borderRadius: 9, minWidth: 82, padding: 9 },
  bloodGroupLabel: { color: '#7f1d1d', fontSize: 9, fontWeight: '700' },
  bloodGroupValue: { color: '#b91c1c', fontSize: 16, fontWeight: '900', marginTop: 3 },
  detail: { backgroundColor: '#f8fafc', borderRadius: 9, flex: 1, minWidth: 0, padding: 9 },
  detailLabel: { color: '#64748b', fontSize: 9, fontWeight: '700' },
  detailValue: { color: '#334155', fontSize: 12, fontWeight: '800', marginTop: 4 },
  acceptButton: { alignItems: 'center', backgroundColor: '#b91c1c', borderRadius: 9, height: 44, justifyContent: 'center', marginTop: 14 },
  acceptButtonDisabled: { backgroundColor: '#94a3b8' },
  acceptButtonText: { color: '#fff', fontSize: 13, fontWeight: '800' },
});
