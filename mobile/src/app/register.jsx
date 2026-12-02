import { Redirect } from 'expo-router';
import AuthForm from '../components/AuthForm';
import { useAuth } from '../context/AuthContext';

export default function RegisterScreen() {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (session) return <Redirect href="/(app)" />;
  return <AuthForm mode="register" />;
}
