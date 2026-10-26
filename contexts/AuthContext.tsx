'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  linkWithCredential,
  signInWithPopup,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signOut,
  updateProfile,
  browserLocalPersistence,
  onAuthStateChanged,
  User,
  AuthCredential,
} from 'firebase/auth';
import { getAuthClient } from '../lib/firebase';
import {
  AuthResult,
  MAX_DISPLAY_NAME_LENGTH,
  errorCode,
  errorCustomEmail,
  isExpectedInputError,
} from '../lib/auth-utils';
import { AuthDialog } from '../components/auth/AuthDialog';

export type { AuthResult } from '../lib/auth-utils';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  /**
   * Monotonic counter bumped whenever the profile is mutated in place (e.g.
   * `updateProfile`). `user` is the same object reference across such mutations
   * and `onAuthStateChanged` only fires on UID changes, so consumers should
   * depend on this value to re-render with fresh profile fields.
   */
  profileRevision: number;
  /** Global auth dialog visibility. Only one AuthDialog is mounted per app. */
  authDialogOpen: boolean;
  openAuthDialog: () => void;
  closeAuthDialog: () => void;
  signInWithGoogle: () => Promise<AuthResult>;
  signUpWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signInWithEmail: (email: string, password: string) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  resendVerificationEmail: () => Promise<AuthResult>;
  /**
   * Set the current user's display name. An empty/whitespace value clears it,
   * so the UI falls back to the email-derived label.
   */
  updateDisplayName: (name: string) => Promise<AuthResult>;
  /**
   * Whether the current user counts as a verified member. Google accounts are
   * treated as verified by default; email/password accounts must have
   * `user.emailVerified === true`.
   */
  isVerifiedUser: boolean;
  /**
   * Re-fetch the current user from Firebase and bump `profileRevision` so
   * consumers re-render. Resolves to the fresh `emailVerified` value (false
   * when there is no signed-in user or the reload fails).
   */
  reloadUser: () => Promise<boolean>;
  /**
   * Return Firebase ID token for the current user, or null if unauthenticated / failed.
   */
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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  // The sign-in <dialog> is mounted only once a user actually asks for it. Keeping
  // it in the tree while closed still emits a full-screen `fixed inset-0` modal
  // (password field, backdrop classes and all) into every page's HTML, which
  // crawlers and automated reviewers read as a login wall. After the first open
  // it stays mounted so closing still restores focus and the native dialog
  // lifecycle (showModal/close) keeps working as before.
  const [authDialogMounted, setAuthDialogMounted] = useState(false);
  // Bumped after in-place profile mutations so useAuth consumers re-render even
  // though the `user` object reference is unchanged.
  const [profileRevision, setProfileRevision] = useState(0);

  // Holds a Google credential returned by an `account-exists-with-different-credential`
  // attempt so the user can finish linking after signing in with their password.
  // Kept in memory only — never persisted — and scoped to the current dialog session.
  const pendingGoogleCredentialRef = useRef<AuthCredential | null>(null);
  // The email the pending Google credential actually belongs to (from Firebase's
  // error.customData). Used to refuse linking to a different account.
  const pendingGoogleEmailRef = useRef<string | null>(null);

  const clearPendingGoogleLink = useCallback(() => {
    pendingGoogleCredentialRef.current = null;
    pendingGoogleEmailRef.current = null;
  }, []);

  const openAuthDialog = useCallback(() => {
    setAuthDialogMounted(true);
    setAuthDialogOpen(true);
  }, []);
  const closeAuthDialog = useCallback(() => {
    clearPendingGoogleLink();
    setAuthDialogOpen(false);
  }, [clearPendingGoogleLink]);

  // Set persistence to local (survives browser sessions)
  useEffect(() => {
    const a = getAuthClient();
    if (!a) return;

    const setAuthPersistence = async () => {
      try {
        await setPersistence(a, browserLocalPersistence);
      } catch (error) {
        console.error('Error setting auth persistence:', error);
      }
    };

    setAuthPersistence();
  }, []);

  // Listen to authentication state changes
  useEffect(() => {
    const a = getAuthClient();
    if (!a) {
      // No auth on server/SSR; mark as not loading on client hydration
      setLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(a, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  /**
   * Link a pending Google credential to the just-authenticated email/password
   * user. This keeps the existing UID (and any history tied to it) instead of
   * creating a second account.
   *
   * The pending credential is only linked when its email matches the account
   * that just signed in. A mismatch means the Google identity belongs to a
   * different account, so we refuse rather than risk cross-account linking.
   */
  const linkPendingGoogleCredential = useCallback(async (): Promise<AuthResult> => {
    const credential = pendingGoogleCredentialRef.current;
    // Nothing to link — this is the only path that may short-circuit as success.
    if (!credential) {
      return { ok: true };
    }

    const a = getAuthClient();
    const currentUser = a?.currentUser ?? null;

    // A credential is waiting but there is no signed-in user to link it to.
    // Report a real failure instead of pretending the link completed.
    if (!currentUser) {
      return { ok: false, code: 'auth/no-current-user-to-link' };
    }

    const pendingEmail = pendingGoogleEmailRef.current;
    const currentEmail = currentUser.email?.toLowerCase() ?? null;

    // Refuse to link unless we can positively confirm the pending Google
    // identity and the signed-in account share the same email. A missing email
    // on either side means we cannot verify ownership, so we never link blindly
    // and never report success.
    const emailsMatch =
      !!pendingEmail && !!currentEmail && pendingEmail.toLowerCase() === currentEmail;
    if (!emailsMatch) {
      clearPendingGoogleLink();
      return { ok: false, code: 'auth/google-email-mismatch', email: pendingEmail ?? undefined };
    }

    try {
      await linkWithCredential(currentUser, credential);
      clearPendingGoogleLink();
      return { ok: true };
    } catch (error) {
      const code = errorCode(error);
      // The runtime is already linked to this account — this specific code is a
      // genuine success. `credential-already-in-use` is NOT: it means the
      // credential lives on a different UID, so it must surface as a failure.
      if (code === 'auth/provider-already-linked') {
        clearPendingGoogleLink();
        return { ok: true };
      }
      console.error('Error linking Google credential, code:', code);
      return { ok: false, code };
    }
  }, [clearPendingGoogleLink]);

  // Sign in with Google (popup)
  const signInWithGoogle = async (): Promise<AuthResult> => {
    // Local dev is served on 127.0.0.1, which Firebase rejects as an
    // unauthorized domain; bounce to the equivalent localhost origin instead.
    const localhostUrl = getLocalhostAuthUrl();
    if (localhostUrl) {
      if (typeof window !== 'undefined') {
        window.location.replace(localhostUrl);
      }
      return { ok: false, code: 'auth/redirecting-to-localhost' };
    }

    const a = getAuthClient();
    if (!a) {
      return { ok: false, code: 'auth/unavailable' };
    }

    const provider = new GoogleAuthProvider();
    try {
      setLoading(true);
      await signInWithPopup(a, provider);
      // A successful Google popup supersedes any pending link intent.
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
        // Firebase exposes the attempted Google credential on the error. Stash
        // it — plus the email it belongs to — so we can link it once the user
        // proves ownership via password. The email is used to reject linking to
        // a different account.
        const credential = GoogleAuthProvider.credentialFromError(
          error as Parameters<typeof GoogleAuthProvider.credentialFromError>[0],
        );
        const customDataEmail = errorCustomEmail(error);
        pendingGoogleCredentialRef.current = credential ?? null;
        pendingGoogleEmailRef.current = customDataEmail;
        // Log only the code — never the error object or credential contents.
        console.error('Google sign-in conflict, code:', code);
        return { ok: false, code, email: customDataEmail ?? undefined };
      }
      console.error('Error signing in with Google, code:', code);
      return { ok: false, code };
    } finally {
      setLoading(false);
    }
  };

  // Create a new account with email + password. Signs the user in immediately
  // and fires a verification email, but does NOT block product usage on it.
  const signUpWithEmail = async (email: string, password: string): Promise<AuthResult> => {
    const a = getAuthClient();
    if (!a) {
      return { ok: false, code: 'auth/unavailable', email };
    }

    // A pending Google credential means the user is trying to link an existing
    // account, not create a new one. Refuse before creating a second email
    // account (which would orphan the Google identity and split history). The
    // pending credential is deliberately preserved so the user can correct the
    // flow by signing in with the matching email instead.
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
      const credential = await createUserWithEmailAndPassword(a, email, password);

      // Account creation succeeded; a failed verification send is non-fatal but
      // must not be reported as sent — the caller surfaces it honestly.
      let emailVerificationSent = false;
      try {
        await sendEmailVerification(credential.user);
        emailVerificationSent = true;
      } catch (verificationError) {
        console.error('Error sending verification email, code:', errorCode(verificationError));
      }

      const linkResult = await linkPendingGoogleCredential();
      if (!linkResult.ok) {
        // The account exists and is signed in, but linking failed. Surface the
        // failure instead of silently swallowing it.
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

  // Sign in with an existing email + password account.
  const signInWithEmail = async (email: string, password: string): Promise<AuthResult> => {
    const a = getAuthClient();
    if (!a) {
      return { ok: false, code: 'auth/unavailable', email };
    }

    // When a Google credential is pending, only the matching email may sign in —
    // otherwise the user could land on the wrong UID and link nothing. Reject
    // before calling Firebase, and keep the pending credential so the user can
    // retype the correct address.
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
      await signInWithEmailAndPassword(a, email, password);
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

  // Send a password reset email. Always reports success to avoid revealing
  // whether an account exists for the address.
  const sendPasswordReset = async (email: string): Promise<AuthResult> => {
    const a = getAuthClient();
    if (!a) {
      return { ok: false, code: 'auth/unavailable', email };
    }
    try {
      await sendPasswordResetEmail(a, email);
      return { ok: true, email };
    } catch (error) {
      const code = errorCode(error);
      console.error('Error sending password reset email, code:', code);
      // Surface only rate limiting; everything else stays indistinguishable
      // from success so account existence cannot be probed.
      if (code === 'auth/too-many-requests') {
        return { ok: false, code, email };
      }
      return { ok: true, email };
    }
  };

  // Re-send the verification email for the current user.
  const resendVerificationEmail = async (): Promise<AuthResult> => {
    const a = getAuthClient();
    const currentUser = a?.currentUser ?? null;
    if (!currentUser) {
      return { ok: false, code: 'auth/no-current-user' };
    }
    try {
      await sendEmailVerification(currentUser);
      return { ok: true, email: currentUser.email ?? undefined };
    } catch (error) {
      const code = errorCode(error);
      console.error('Error resending verification email, code:', code);
      return { ok: false, code };
    }
  };

  // Update the current user's display name. A blank value clears it so the UI
  // falls back to the email-derived label. No uniqueness check by design.
  const updateDisplayName = async (name: string): Promise<AuthResult> => {
    const a = getAuthClient();
    const currentUser = a?.currentUser ?? null;
    if (!currentUser) {
      return { ok: false, code: 'auth/no-current-user' };
    }

    const trimmed = name.trim();
    if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
      return { ok: false, code: 'auth/display-name-too-long' };
    }

    try {
      await updateProfile(currentUser, { displayName: trimmed || null });
      // updateProfile mutates the current user in place. `auth.currentUser` is
      // the same object reference, so setting it would let React bail out and
      // onAuthStateChanged only reports UID changes. Bump the revision instead
      // so every useAuth consumer re-renders with the fresh display name.
      setProfileRevision((revision) => revision + 1);
      return { ok: true };
    } catch (error) {
      const code = errorCode(error);
      console.error('Error updating display name, code:', code);
      return { ok: false, code };
    }
  };

  // Google-authenticated accounts are considered verified; email/password
  // accounts must have had their address confirmed.
  const isVerifiedUser = Boolean(
    user &&
      (user.emailVerified || user.providerData.some((p) => p.providerId === 'google.com')),
  );

  // Re-fetch the user record so a verification that happened in another tab or
  // via the email link is picked up. Reloading mutates the in-place user object,
  // so bump the revision to force consumers to re-render.
  const reloadUser = async (): Promise<boolean> => {
    const a = getAuthClient();
    const currentUser = a?.currentUser ?? null;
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

  /**
   * Return Firebase ID token for the current user, or null if unauthenticated / failed.
   */
  const getIdToken = useCallback(async (): Promise<string | null> => {
    try {
      const a = getAuthClient();
      const currentUser = a?.currentUser;
      if (!currentUser) return null;
      return await currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  // Sign out
  const logout = async () => {
    try {
      setLoading(true);
      clearPendingGoogleLink();
      const a = getAuthClient();
      if (!a) return;
      await signOut(a);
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
