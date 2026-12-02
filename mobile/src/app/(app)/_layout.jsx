import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';

export default function AuthenticatedLayout() {
  const { session, loading } = useAuth();
  if (loading) {
    return <View style={styles.container}><ActivityIndicator color="#b91c1c" size="large" /></View>;
  }
  if (!session) return <Redirect href="/login" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', backgroundColor: '#f8fafc', flex: 1, justifyContent: 'center' },
});
