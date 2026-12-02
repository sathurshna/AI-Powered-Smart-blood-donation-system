import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const SESSION_KEY = 'donor_session';
const AuthContext = createContext(null);

async function readSavedSession() {
  const savedSession = await AsyncStorage.getItem(SESSION_KEY);
  return savedSession ? JSON.parse(savedSession) : null;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState('');

  const loadSession = useCallback(async () => {
    try {
      const savedSession = await readSavedSession();
      setStorageError('');
      setSession(savedSession);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'Could not restore your saved session.');
    } finally {
      setLoading(false);
    }
  }, []);

  const restoreSession = useCallback(async () => {
    setLoading(true);
    await loadSession();
  }, [loadSession]);

  useEffect(() => {
    let active = true;
    readSavedSession()
      .then((savedSession) => {
        if (!active) return;
        setStorageError('');
        setSession(savedSession);
      })
      .catch((error) => {
        if (active) {
          setStorageError(error instanceof Error ? error.message : 'Could not restore your saved session.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (user, token) => {
    const nextSession = { user, token };
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    setStorageError('');
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setSession(null);
  }, []);

  const value = useMemo(() => ({
    session,
    loading,
    storageError,
    restoreSession,
    signIn,
    signOut,
  }), [session, loading, storageError, restoreSession, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
