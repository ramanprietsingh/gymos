import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase.ts';
import type { LocaleCode, TrustedAuthContext } from '../types/gymos.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  sessionLoading: boolean;
  sessionError: string | null;
  trustedUser: TrustedAuthContext | null;
  locale: LocaleCode;
  setLocale: (loc: LocaleCode) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  if (code === 'auth/operation-not-allowed') {
    return 'Email & password sign-in is not enabled on this project yet. Please use Continue with Google or explore the Demo Sandbox.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Check your credentials or use Continue with Google.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many sign-in attempts. Please wait a moment and try again.';
  }
  if (code === 'auth/invalid-email') {
    return 'Enter a valid email address.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in window was closed before completion.';
  }
  return err instanceof Error ? err.message : 'Sign-in failed.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [trustedUser, setTrustedUser] = useState<TrustedAuthContext | null>(null);
  const [locale, setLocaleState] = useState<LocaleCode>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('gymos_locale') : null;
    return saved === 'hi' ? 'hi' : 'en';
  });

  const setLocale = useCallback((loc: LocaleCode) => {
    setLocaleState(loc);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('gymos_locale', loc);
    }
  }, []);

  const fetchTrustedSession = useCallback(async (user: User | null) => {
    if (!user) {
      setTrustedUser(null);
      setSessionError(null);
      setSessionLoading(false);
      return;
    }

    setSessionLoading(true);
    setSessionError(null);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch('/api/auth/session', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${idToken}`,
          Accept: 'application/json',
        },
      });
      const data = (await response.json()) as { user?: TrustedAuthContext; error?: string };
      if (!response.ok || !data.user) {
        throw new Error(data.error || 'Failed to verify trusted session.');
      }
      setTrustedUser(data.user);
    } catch (err) {
      setTrustedUser(null);
      setSessionError(err instanceof Error ? err.message : 'Authentication verification failed.');
    } finally {
      setSessionLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      void fetchTrustedSession(user);
    });
    return unsubscribe;
  }, [fetchTrustedSession]);

  const signInWithGoogle = useCallback(async () => {
    setSessionError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setSessionError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setTrustedUser(null);
    setSessionError(null);
  }, []);

  const refreshSession = useCallback(async () => {
    await fetchTrustedSession(auth.currentUser);
  }, [fetchTrustedSession]);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        authReady,
        sessionLoading,
        sessionError,
        trustedUser,
        locale,
        setLocale,
        signInWithGoogle,
        signInWithEmail,
        sendPasswordReset,
        logout,
        refreshSession,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
