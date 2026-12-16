'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { Auth, AuthCredential, User } from 'firebase/auth';
import {
  AuthResult,
  MAX_DISPLAY_NAME_LENGTH,
  errorCode,
  errorCustomEmail,
  isExpectedInputError,
} from '../lib/auth-utils';

const AuthDialog = dynamic(
  () => import('../components/auth/AuthDialog').then((m) => m.AuthDialog),
  { ssr: false }
);

const AUTH_HINT_KEY = 'tm:auth_hint';

export type { AuthResult } from '../lib/auth-utils';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  profileRevision: number;
  authDialogOpen: boolean;
  openAuthDialog: () => void;
  closeAuthDialog: () => void;
  signInWithGoogle: () => Promise<AuthResult>;
  signUpWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signInWithEmail: (email: string, password: string) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  resendVerificationEmail: () => Promise<AuthResult>;
  updateDisplayName: (name: string) => Promise<AuthResult>;
  isVerifiedUser: boolean;
  reloadUser: () => Promise<boolean>;
  getIdToken: () => Promise<string | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getLocalhostAuthUrl(): string | null {
  if (typeof window === 'undefined' || window.location.hostname !== '127.0.0.1') {
    return null;
  }

  const targetUrl = new URL(window.location.href);
  targetUrl.hostname = 'localhost';
  return targetUrl.toString();
}

function shouldRedirectToLocalhost(error?: unknown): boolean {
  const localhostUrl = getLocalhostAuthUrl();
  if (!localhostUrl) return false;

  if (!error) return true;

  return errorCode(error) === 'auth/unauthorized-domain';
}

type FirebaseAuthModule = typeof import('firebase/auth');

interface LoadedFirebaseAuth {
  auth: Auth | null;
  fbAuth: FirebaseAuthModule;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // Start as resolved (`loading: false`) so guest visitors — the vast majority
  // of traffic — never see the Sign in button flash disabled/dimmed on first
  // paint. The mount effect only flips to `true` when a returning session hint
  // or an auth-critical route means Firebase must restore state first.
  const [loading, setLoading] = useState(false);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [authDialogMounted, setAuthDialogMounted] = useState(false);
  const [profileRevision, setProfileRevision] = useState(0);

  const pendingGoogleCredentialRef = useRef<AuthCredential | null>(null);
  const pendingGoogleEmailRef = useRef<string | null>(null);
  const loadedAuthRef = useRef<Promise<LoadedFirebaseAuth> | null>(null);
  const unsubscribeAuthRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (unsubscribeAuthRef.current) {
        unsubscribeAuthRef.current();
        unsubscribeAuthRef.current = null;
      }
    };
  }, []);

  /**
   * Lazily loads `firebase/auth` + `lib/firebase`, configures persistence, and
   * attaches the single `onAuthStateChanged` listener. Cached for the page lifetime
   * so guest initial load pays zero Firebase parse/download cost on slow devices.
   */
  const ensureFirebaseAuth = useCallback((): Promise<LoadedFirebaseAuth> => {
    if (!loadedAuthRef.current) {
      loadedAuthRef.current = Promise.all([
        import('firebase/auth'),
        import('../lib/firebase'),
      ])
        .then(async ([fbAuth, firebaseLib]) => {
          const auth = firebaseLib.getAuthClient();
          if (auth) {
            try {
              await fbAuth.setPersistence(auth, fbAuth.browserLocalPersistence);
            } catch (error) {
              console.error('Error setting auth persistence:', error);
            }
            if (!unsubscribeAuthRef.current && mountedRef.current) {
              unsubscribeAuthRef.current = fbAuth.onAuthStateChanged(auth, (nextUser) => {
                if (!mountedRef.current) return;
                setUser(nextUser);
                setLoading(false);
                try {
                  if (nextUser) {
                    window.localStorage.setItem(AUTH_HINT_KEY, '1');
                  } else {
                    window.localStorage.removeItem(AUTH_HINT_KEY);
                  }
                } catch {
                  // ignore storage errors
                }
              });
            }
          } else if (mountedRef.current) {
            // Firebase unavailable: clear any stale hint so downstream Pro/ad
            // gating can resolve instead of waiting forever.
            try {
              window.localStorage.removeItem(AUTH_HINT_KEY);
            } catch {
              // ignore storage errors
            }
            setLoading(false);
          }
          return { auth, fbAuth };
        })
        .catch((err) => {
          if (mountedRef.current) setLoading(false);
          loadedAuthRef.current = null;
          throw err;
        });
    }
    return loadedAuthRef.current;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let hasHint = false;
    try {
      hasHint = window.localStorage.getItem(AUTH_HINT_KEY) === '1';
    } catch {
      hasHint = false;
    }

    const path = window.location.pathname || '';
    const isAuthCriticalRoute =
      path.startsWith('/profile') || path.startsWith('/create') || path.startsWith('/claim');

    if (hasHint || isAuthCriticalRoute) {
      setLoading(true);
      void ensureFirebaseAuth();
      return;
    }

    // Guests get instant UI (no loading spinner), while returning signed-in users
    // without a hint still get hydrated during idle time.
    setLoading(false);

    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(() => {
        void ensureFirebaseAuth();
      }, { timeout: 2500 });
      return () => w.cancelIdleCallback?.(idleId);
    }

    const timer = window.setTimeout(() => {
      void ensureFirebaseAuth();
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [ensureFirebaseAuth]);

  const clearPendingGoogleLink = useCallback(() => {
    pendingGoogleCredentialRef.current = null;
    pendingGoogleEmailRef.current = null;
  }, []);

  const openAuthDialog = useCallback(() => {
    setAuthDialogMounted(true);
    setAuthDialogOpen(true);
    void ensureFirebaseAuth();
  }, [ensureFirebaseAuth]);

  const closeAuthDialog = useCallback(() => {
    clearPendingGoogleLink();
    setAuthDialogOpen(false);
  }, [clearPendingGoogleLink]);

  const linkPendingGoogleCredential = useCallback(async (): Promise<AuthResult> => {
    const credential = pendingGoogleCredentialRef.current;
    if (!credential) {
      return { ok: true };
    }

    const { auth, fbAuth } = await ensureFirebaseAuth();
    const currentUser = auth?.currentUser ?? null;

    if (!currentUser) {
      return { ok: false, code: 'auth/no-current-user-to-link' };
    }

    const pendingEmail = pendingGoogleEmailRef.current;
    const currentEmail = currentUser.email?.toLowerCase() ?? null;

    const emailsMatch =
      !!pendingEmail && !!currentEmail && pendingEmail.toLowerCase() === currentEmail;
    if (!emailsMatch) {
      clearPendingGoogleLink();
      return { ok: false, code: 'auth/google-email-mismatch', email: pendingEmail ?? undefined };
    }

    try {
      await fbAuth.linkWithCredential(currentUser, credential);
      clearPendingGoogleLink();
      return { ok: true };
    } catch (error) {
      const code = errorCode(error);
      if (code === 'auth/provider-already-linked') {
        clearPendingGoogleLink();
        return { ok: true };
      }
      console.error('Error linking Google credential, code:', code);
      return { ok: false, code };
    }
  }, [clearPendingGoogleLink, ensureFirebaseAuth]);

  const signInWithGoogle = async (): Promise<AuthResult> => {
    const localhostUrl = getLocalhostAuthUrl();
    if (localhostUrl) {
      if (typeof window !== 'undefined') {
        window.location.replace(localhostUrl);
      }
      return { ok: false, code: 'auth/redirecting-to-localhost' };
    }

    const { auth, fbAuth } = await ensureFirebaseAuth();
    if (!auth) {
      return { ok: false, code: 'auth/unavailable' };
    }

    const provider = new fbAuth.GoogleAuthProvider();
    try {
      setLoading(true);
      await fbAuth.signInWithPopup(auth, provider);
      clearPendingGoogleLink();
      return { ok: true };
    } catch (error) {
      if (shouldRedirectToLocalhost(error)) {
        const redirectUrl = getLocalhostAuthUrl();
        if (redirectUrl && typeof window !== 'undefined') {
          window.location.replace(redirectUrl);
        }
        return { ok: false, code: 'auth/redirecting-to-localhost' };
      }

      const code = errorCode(error);
      if (code === 'auth/account-exists-with-different-credential') {
        const credential = fbAuth.GoogleAuthProvider.credentialFromError(
          error as Parameters<typeof fbAuth.GoogleAuthProvider.credentialFromError>[0],
        );
        const customDataEmail = errorCustomEmail(error);
        pendingGoogleCredentialRef.current = credential ?? null;
        pendingGoogleEmailRef.current = customDataEmail;
        console.error('Google sign-in conflict, code:', code);
        return { ok: false, code, email: customDataEmail ?? undefined };
      }
      console.error('Error signing in with Google, code:', code);
      return { ok: false, code };
    } finally {
      setLoading(false);
    }
  };

  const signUpWithEmail = async (email: string, password: string): Promise<AuthResult> => {
    const { auth, fbAuth } = await ensureFirebaseAuth();
    if (!auth) {
      return { ok: false, code: 'auth/unavailable', email };
    }

    const pendingGoogleEmail = pendingGoogleEmailRef.current;
    if (pendingGoogleCredentialRef.current) {
      return {
        ok: false,
        code: 'auth/link-pending-use-sign-in',
        email: pendingGoogleEmail ?? undefined,
      };
    }

    try {
      setLoading(true);
      const credential = await fbAuth.createUserWithEmailAndPassword(auth, email, password);

      let emailVerificationSent = false;
      try {
        await fbAuth.sendEmailVerification(credential.user);
        emailVerificationSent = true;
      } catch (verificationError) {
        console.error('Error sending verification email, code:', errorCode(verificationError));
      }

      const linkResult = await linkPendingGoogleCredential();
      if (!linkResult.ok) {
        return { ...linkResult, email, emailVerificationSent };
      }
      return { ok: true, email, emailVerificationSent };
    } catch (error) {
      const code = errorCode(error);
      if (!isExpectedInputError(code)) {
        console.error('Error creating account with email, code:', code);
      }
      return { ok: false, code, email };
    } finally {
      setLoading(false);
    }
  };

  const signInWithEmail = async (email: string, password: string): Promise<AuthResult> => {
    const { auth, fbAuth } = await ensureFirebaseAuth();
    if (!auth) {
      return { ok: false, code: 'auth/unavailable', email };
    }

    const pendingGoogleEmail = pendingGoogleEmailRef.current;
    if (
      pendingGoogleCredentialRef.current &&
      !!pendingGoogleEmail &&
      email.trim().toLowerCase() !== pendingGoogleEmail.toLowerCase()
    ) {
      return {
        ok: false,
        code: 'auth/link-pending-email-mismatch',
        email: pendingGoogleEmail,
      };
    }

    try {
      setLoading(true);
      await fbAuth.signInWithEmailAndPassword(auth, email, password);
      const linkResult = await linkPendingGoogleCredential();
      if (!linkResult.ok) {
        return linkResult;
      }
      return { ok: true, email };
    } catch (error) {
      const code = errorCode(error);
      if (!isExpectedInputError(code)) {
        console.error('Error signing in with email, code:', code);
      }
      return { ok: false, code, email };
    } finally {
      setLoading(false);
    }
  };

  const sendPasswordReset = async (email: string): Promise<AuthResult> => {
    const { auth, fbAuth } = await ensureFirebaseAuth();
    if (!auth) {
      return { ok: false, code: 'auth/unavailable', email };
    }
    try {
      await fbAuth.sendPasswordResetEmail(auth, email);
      return { ok: true, email };
    } catch (error) {
      const code = errorCode(error);
      console.error('Error sending password reset email, code:', code);
      if (code === 'auth/too-many-requests') {
        return { ok: false, code, email };
      }
      return { ok: true, email };
    }
  };

  const resendVerificationEmail = async (): Promise<AuthResult> => {
    const { auth, fbAuth } = await ensureFirebaseAuth();
    const currentUser = auth?.currentUser ?? null;
    if (!currentUser) {
      return { ok: false, code: 'auth/no-current-user' };
    }
    try {
      await fbAuth.sendEmailVerification(currentUser);
      return { ok: true, email: currentUser.email ?? undefined };
    } catch (error) {
      const code = errorCode(error);
      console.error('Error resending verification email, code:', code);
      return { ok: false, code };
    }
  };

  const updateDisplayName = async (name: string): Promise<AuthResult> => {
    const { auth, fbAuth } = await ensureFirebaseAuth();
    const currentUser = auth?.currentUser ?? null;
    if (!currentUser) {
      return { ok: false, code: 'auth/no-current-user' };
    }

    const trimmed = name.trim();
    if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
      return { ok: false, code: 'auth/display-name-too-long' };
    }

    try {
      await fbAuth.updateProfile(currentUser, { displayName: trimmed || null });
      setProfileRevision((revision) => revision + 1);
      return { ok: true };
    } catch (error) {
      const code = errorCode(error);
      console.error('Error updating display name, code:', code);
      return { ok: false, code };
    }
  };

  const isVerifiedUser = Boolean(
    user &&
      (user.emailVerified || user.providerData.some((p) => p.providerId === 'google.com')),
  );

  const reloadUser = async (): Promise<boolean> => {
    const { auth } = await ensureFirebaseAuth();
    const currentUser = auth?.currentUser ?? null;
    if (!currentUser) return false;
    try {
      await currentUser.reload();
      setProfileRevision((r) => r + 1);
      return Boolean(currentUser.emailVerified);
    } catch (error) {
      console.error('Error reloading user:', error);
      return false;
    }
  };

  const getIdToken = useCallback(async (): Promise<string | null> => {
    try {
      if (!loadedAuthRef.current) {
        let hasHint = false;
        try {
          hasHint = window.localStorage.getItem(AUTH_HINT_KEY) === '1';
        } catch {
          hasHint = false;
        }
        if (!hasHint) return null;
      }
      const { auth } = await ensureFirebaseAuth();
      const currentUser = auth?.currentUser;
      if (!currentUser) return null;
      return await currentUser.getIdToken();
    } catch {
      return null;
    }
  }, [ensureFirebaseAuth]);

  const logout = async () => {
    try {
      setLoading(true);
      clearPendingGoogleLink();
      const { auth, fbAuth } = await ensureFirebaseAuth();
      if (!auth) return;
      await fbAuth.signOut(auth);
      try {
        window.localStorage.removeItem(AUTH_HINT_KEY);
      } catch {
        // ignore
      }
    } catch (error) {
      console.error('Error signing out', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const value = {
    user,
    loading,
    profileRevision,
    authDialogOpen,
    openAuthDialog,
    closeAuthDialog,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    updateDisplayName,
    isVerifiedUser,
    reloadUser,
    getIdToken,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      {authDialogMounted ? <AuthDialog /> : null}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
