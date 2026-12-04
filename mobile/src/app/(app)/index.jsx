import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';

export default function DonorHomeScreen() {
  const { session, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  async function handleSignOut() {
    setSigningOut(true);
    setError('');
    try {
      await signOut();
      router.replace('/login');
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : 'Could not sign out.');
      setSigningOut(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.badge}><Text style={styles.badgeText}>DONOR HOME</Text></View>
        <Text style={styles.title}>You’re signed in</Text>
        <Text style={styles.email}>{session?.user?.email}</Text>
        <Text style={styles.note}>Keep your donor information and availability up to date.</Text>
        <Link href="/(app)/profile" style={styles.profileLink}>Manage donor profile</Link>
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <Pressable disabled={signingOut} onPress={handleSignOut} style={styles.button}>
          {signingOut
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>Sign out</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', backgroundColor: '#f8fafc', flex: 1, justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#fff', borderColor: '#e2e8f0', borderRadius: 20, borderWidth: 1, maxWidth: 440, padding: 28, width: '100%' },
  badge: { alignSelf: 'flex-start', backgroundColor: '#fef2f2', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  badgeText: { color: '#b91c1c', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  title: { color: '#0f172a', fontSize: 27, fontWeight: '800', marginTop: 20 },
  email: { color: '#334155', fontSize: 15, marginTop: 8 },
  note: { color: '#64748b', fontSize: 14, lineHeight: 21, marginTop: 14 },
  profileLink: { alignSelf: 'flex-start', color: '#b91c1c', fontSize: 14, fontWeight: '800', marginTop: 14 },
  error: { color: '#991b1b', fontSize: 13, marginTop: 15 },
  button: { alignItems: 'center', backgroundColor: '#b91c1c', borderRadius: 10, height: 48, justifyContent: 'center', marginTop: 24 },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '800' },
});
