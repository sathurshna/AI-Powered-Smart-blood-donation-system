import { Redirect } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';

export default function Index() {
  const { session, loading, storageError, restoreSession } = useAuth();

  if (loading) {
    return <View style={styles.container}><ActivityIndicator color="#b91c1c" size="large" /></View>;
  }
  if (storageError) {
    return (
      <View style={styles.container}>
        <Text style={styles.error}>{storageError}</Text>
        <Pressable onPress={restoreSession} style={styles.button}>
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }
  return <Redirect href={session ? '/(app)' : '/login'} />;
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', backgroundColor: '#f8fafc', flex: 1, justifyContent: 'center', padding: 24 },
  error: { color: '#991b1b', fontSize: 14, marginBottom: 16, textAlign: 'center' },
  button: { backgroundColor: '#b91c1c', borderRadius: 9, paddingHorizontal: 20, paddingVertical: 12 },
  buttonText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
