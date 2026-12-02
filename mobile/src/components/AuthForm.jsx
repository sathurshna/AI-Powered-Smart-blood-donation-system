import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, router } from 'expo-router';
import { login, registerDonor } from '../services/auth';
import { useAuth } from '../context/AuthContext';

export default function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (isRegister && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (isRegister && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      if (isRegister) {
        await registerDonor(normalizedEmail, password);
      }

      // Registration creates the user but does not issue a token, so log in after sign-up.
      const result = await login(normalizedEmail, password);
      const user = result.user || { email: normalizedEmail, role: result.role };
      if (!result.token || user.role !== 'donor') {
        throw new Error('The API did not return a valid donor session.');
      }
      await signIn(user, result.token);
      router.replace('/(app)');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.keyboard}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.brandMark}><Text style={styles.drop}>♥</Text></View>
          <Text style={styles.eyebrow}>SMARTBLOOD DONOR</Text>
          <Text style={styles.title}>{isRegister ? 'Join as a donor' : 'Welcome back'}</Text>
          <Text style={styles.subtitle}>
            {isRegister
              ? 'Create your donor account to help when it matters.'
              : 'Sign in to continue to your donor account.'}
          </Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor="#94a3b8"
            returnKeyType="next"
            style={styles.input}
            value={email}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            autoComplete={isRegister ? 'new-password' : 'password'}
            onChangeText={setPassword}
            placeholder={isRegister ? 'At least 6 characters' : 'Your password'}
            placeholderTextColor="#94a3b8"
            returnKeyType={isRegister ? 'next' : 'done'}
            secureTextEntry
            style={styles.input}
            value={password}
          />

          {isRegister && (
            <>
              <Text style={styles.label}>Confirm password</Text>
              <TextInput
                autoComplete="new-password"
                onChangeText={setConfirmPassword}
                placeholder="Re-enter your password"
                placeholderTextColor="#94a3b8"
                returnKeyType="done"
                secureTextEntry
                style={styles.input}
                value={confirmPassword}
              />
            </>
          )}

          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={handleSubmit}
            style={({ pressed }) => [styles.submit, (pressed || busy) && styles.submitPressed]}
          >
            {busy
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.submitText}>{isRegister ? 'Create donor account' : 'Sign in'}</Text>}
          </Pressable>

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>
              {isRegister ? 'Already have an account? ' : 'New to SmartBlood? '}
            </Text>
            <Link href={isRegister ? '/login' : '/register'} style={styles.link}>
              {isRegister ? 'Sign in' : 'Create account'}
            </Link>
          </View>
        </View>
        <Text style={styles.footer}>Donor accounts only · Your account is protected</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboard: { flex: 1, backgroundColor: '#f8fafc' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  card: {
    alignSelf: 'center',
    backgroundColor: '#fff',
    borderColor: '#e2e8f0',
    borderRadius: 20,
    borderWidth: 1,
    maxWidth: 440,
    padding: 26,
    width: '100%',
  },
  brandMark: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#b91c1c',
    borderRadius: 18,
    height: 56,
    justifyContent: 'center',
    marginBottom: 18,
    width: 56,
  },
  drop: { color: '#fff', fontSize: 24, fontWeight: '800' },
  eyebrow: { color: '#b91c1c', fontSize: 11, fontWeight: '800', letterSpacing: 1.6, textAlign: 'center' },
  title: { color: '#0f172a', fontSize: 27, fontWeight: '800', marginTop: 8, textAlign: 'center' },
  subtitle: { color: '#64748b', fontSize: 14, lineHeight: 21, marginBottom: 22, marginTop: 8, textAlign: 'center' },
  label: { color: '#334155', fontSize: 13, fontWeight: '700', marginBottom: 7, marginTop: 13 },
  input: {
    backgroundColor: '#fff',
    borderColor: '#cbd5e1',
    borderRadius: 10,
    borderWidth: 1,
    color: '#0f172a',
    fontSize: 15,
    height: 48,
    paddingHorizontal: 13,
  },
  error: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderRadius: 9,
    borderWidth: 1,
    color: '#991b1b',
    fontSize: 13,
    marginTop: 16,
    padding: 11,
  },
  submit: {
    alignItems: 'center',
    backgroundColor: '#b91c1c',
    borderRadius: 10,
    height: 50,
    justifyContent: 'center',
    marginTop: 22,
  },
  submitPressed: { backgroundColor: '#991b1b', opacity: 0.9 },
  submitText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  switchRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 20 },
  switchText: { color: '#64748b', fontSize: 13 },
  link: { color: '#b91c1c', fontSize: 13, fontWeight: '800' },
  footer: { color: '#94a3b8', fontSize: 12, marginTop: 20, textAlign: 'center' },
});
