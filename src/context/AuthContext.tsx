import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase.ts';
import type {
  BranchScope,
  LocaleCode,
  OrgRole,
  OrgStatus,
  PlatformAdminRole,
  TrustedAuthContext,
} from '../types/gymos.ts';
import { BLUEPRINT_LIMITS } from '../types/gymos.ts';

const OWNER_EMAIL = 'ramanprietsingh@gmail.com';

async function resolveSessionFromFirestore(user: User): Promise<TrustedAuthContext> {
  const email = (user.email || '').toLowerCase();
  const displayName = user.displayName?.trim() || email.split('@')[0] || 'User';

  if (!user.emailVerified) {
    throw new Error('Email verification is required.');
  }

  // 1. Platform owner or active platform_admins record
  if (email === OWNER_EMAIL) {
    return {
      uid: user.uid,
      email,
      emailVerified: user.emailVerified,
      displayName,
      portalRole: 'SUPER_ADMIN',
      platformRole: 'SUPER_ADMIN',
      authorizedBranchIds: [],
    };
  }

  try {
    const adminSnap = await getDoc(doc(db, 'platform_admins', user.uid));
    if (adminSnap.exists()) {
      const adminData = adminSnap.data() as {
        status?: string;
        role?: PlatformAdminRole;
        displayName?: string;
      };
      if (adminData.status === 'ACTIVE') {
        return {
          uid: user.uid,
          email,
          emailVerified: user.emailVerified,
          displayName: adminData.displayName || displayName,
          portalRole: 'SUPER_ADMIN',
          platformRole: adminData.role === 'PLATFORM_OPS' ? 'PLATFORM_OPS' : 'SUPER_ADMIN',
          authorizedBranchIds: [],
        };
      }
    }
  } catch {
    // Non-admins may not have a platform_admins document
  }

  // 2. Gym Admin membership via user_memberships -> organizations + organization_users
  try {
    const membershipSnap = await getDoc(doc(db, 'user_memberships', user.uid));
    if (membershipSnap.exists()) {
      const membership = membershipSnap.data() as {
        status?: string;
        portalRole?: string;
        organizationId?: string;
      };
      if (
        membership.status === 'ACTIVE' &&
        membership.portalRole === 'GYM_ADMIN' &&
        membership.organizationId &&
        BLUEPRINT_LIMITS.ID_PATTERN.test(membership.organizationId)
      ) {
        const orgId = membership.organizationId;
        const [orgSnap, orgUserSnap] = await Promise.all([
          getDoc(doc(db, 'organizations', orgId)),
          getDoc(doc(db, 'organizations', orgId, 'organization_users', user.uid)),
        ]);

        if (!orgSnap.exists() || !orgUserSnap.exists()) {
          throw new Error('Organization membership is inactive or missing.');
        }

        const org = orgSnap.data() as { id?: string; name?: string; status?: OrgStatus };
        const orgUser = orgUserSnap.data() as {
          status?: string;
          role?: OrgRole;
          branchScope?: BranchScope;
          authorizedBranchIds?: string[];
        };

        if (orgUser.status !== 'ACTIVE') {
          throw new Error('Organization membership is inactive or missing.');
        }

        if (org.status === 'SUSPENDED' || org.status === 'CANCELLED') {
          throw new Error(`Organization account is ${org.status.toLowerCase()}.`);
        }

        return {
          uid: user.uid,
          email,
          emailVerified: user.emailVerified,
          displayName,
          portalRole: 'GYM_ADMIN',
          organizationId: org.id || orgId,
          organizationName: org.name || 'Gym Workspace',
          orgStatus: org.status || 'TRIAL',
          orgRole: orgUser.role || 'GYM_ADMIN',
          branchScope: orgUser.branchScope || 'ALL',
          authorizedBranchIds: Array.isArray(orgUser.authorizedBranchIds)
            ? orgUser.authorizedBranchIds
            : [],
        };
      }
    }
  } catch (err) {
    if (
      err instanceof Error &&
      /inactive|missing|suspended|cancelled/i.test(err.message)
    ) {
      throw err;
    }
    // Otherwise fall through to UNBOARDED
  }

  return {
    uid: user.uid,
    email,
    emailVerified: user.emailVerified,
    displayName,
    portalRole: 'UNBOARDED',
    authorizedBranchIds: [],
  };
}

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
    return 'Email & password sign-in is not enabled on this project yet. Please use Continue with Google.';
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
  if (code === 'auth/popup-blocked') {
    return 'Browser blocked the Google sign-in popup. Allow popups for this site or open the app in a new tab and try again.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'Another sign-in popup is already open. Please close it and try again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error during sign-in. Please check your internet connection and try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not yet added to Firebase Authorized Domains. Add it in Firebase Console -> Authentication -> Settings -> Authorized domains.';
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
      let resolved: TrustedAuthContext | null = null;
      let shouldFallbackToFirestore = false;

      try {
        const response = await fetch('/api/auth/session', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${idToken}`,
            Accept: 'application/json',
          },
        });
        const contentType = response.headers.get('content-type') || '';

        if (response.status === 404 || !contentType.includes('application/json')) {
          // Static hosting (e.g., Hostinger public_html without Node.js API server)
          shouldFallbackToFirestore = true;
        } else {
          const data = (await response.json()) as { user?: TrustedAuthContext; error?: string };
          if (!response.ok || !data.user) {
            throw new Error(data.error || 'Failed to verify trusted session.');
          }
          resolved = data.user;
        }
      } catch (apiErr) {
        if (apiErr instanceof TypeError) {
          // Network/unreachable API route on static hosts
          shouldFallbackToFirestore = true;
        } else {
          throw apiErr;
        }
      }

      if (shouldFallbackToFirestore || !resolved) {
        resolved = await resolveSessionFromFirestore(user);
      }

      setTrustedUser(resolved);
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
