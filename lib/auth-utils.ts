/**
 * Shared, framework-agnostic authentication helpers.
 *
 * These are deliberately free of Firebase imports and React so both the auth
 * provider and UI components can depend on them without pulling in a runtime.
 */

/** Minimum number of characters accepted for a new password. */
export const MIN_PASSWORD_LENGTH = 6;

/** Maximum length for a user-provided display name. */
export const MAX_DISPLAY_NAME_LENGTH = 40;

export interface AuthResult {
  /** Whether the operation completed without throwing. */
  ok: boolean;
  /** Machine-readable reason for a failed operation, safe to map to friendly copy. */
  code?: string;
  /** Echoed back for flows that need to know which address was targeted (reset/resend/linking). */
  email?: string;
  /** Set on a successful sign-up: true when the verification email was accepted by Firebase. */
  emailVerificationSent?: boolean;
}

/**
 * Extract a stable Firebase error code without leaking the raw error object.
 */
export function errorCode(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string'
  ) {
    return (error as { code: string }).code;
  }
  return 'auth/unknown';
}

/**
 * Codes that represent expected user input outcomes rather than unexpected
 * faults. These are already mapped to friendly UI copy, so they must not be
 * logged as errors (which would surface Next.js dev error overlays).
 */
export function isExpectedInputError(code: string): boolean {
  return code === 'auth/email-already-in-use' || code === 'auth/invalid-credential';
}

/**
 * Read `error.customData.email` (set by Firebase on
 * `account-exists-with-different-credential`) without exposing the raw error.
 */
export function errorCustomEmail(error: unknown): string | null {
  if (typeof error !== 'object' || error === null || !('customData' in error)) {
    return null;
  }
  const customData = (error as { customData?: unknown }).customData;
  if (
    typeof customData === 'object' &&
    customData !== null &&
    'email' in customData &&
    typeof (customData as { email?: unknown }).email === 'string'
  ) {
    return (customData as { email: string }).email;
  }
  return null;
}

/**
 * Map Firebase auth error codes to concise, in-line copy. Returns `null` for
 * codes that should be treated as a non-blocking notice instead of an error.
 */
export function describeAuthError(
  code: string | undefined,
  mode: 'sign-in' | 'create-account',
  pendingEmail?: string | null,
): string | null {
  const pendingHint = pendingEmail
    ? `Sign in with ${pendingEmail} to link this Google account.`
    : 'Sign in with the same email as your Google account to link it.';
  switch (code) {
    case undefined:
    case 'auth/unknown':
      return 'Something went wrong. Please try again.';
    case 'auth/no-current-user-to-link':
      return "You're not signed in, so we couldn't link that Google account. Please try again.";
    case 'auth/link-pending-use-sign-in':
      return `A Google account is waiting to be linked. ${pendingHint}`;
    case 'auth/link-pending-email-mismatch':
      return `That email doesn't match the Google account waiting to be linked. ${pendingHint}`;
    case 'auth/invalid-email':
      return "That email address doesn't look right.";
    case 'auth/missing-password':
      return 'Enter your password to continue.';
    case 'auth/weak-password':
      return `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password is incorrect.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was closed before it finished.';
    case 'auth/cancelled-popup-request':
      return null;
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Allow popups and try again.';
    case 'auth/operation-not-allowed':
      return "This sign-in method isn't available right now.";
    case 'auth/network-request-failed':
      return 'Network problem. Check your connection and try again.';
    case 'auth/requires-recent-login':
      return 'Please sign in again to continue.';
    case 'auth/no-current-user':
      return 'Your session expired. Please sign in again.';
    case 'auth/provider-already-linked':
      return 'This Google account is already linked.';
    case 'auth/credential-already-in-use':
      return 'That Google account is already linked to a different account. Sign in with the account it belongs to.';
    case 'auth/google-email-mismatch':
      return 'That Google account belongs to a different email. Sign in with the matching account to link it.';
    default:
      if (mode === 'create-account') {
        return "We couldn't create your account. Please try again.";
      }
      return "We couldn't sign you in. Please try again.";
  }
}

/**
 * Lightweight email shape check. Firebase performs the authoritative validation;
 * this only catches obvious input mistakes before a network round-trip.
 */
export function validateEmail(email: string): { valid: boolean; error?: string } {
  if (!email.trim()) {
    return { valid: false, error: 'Enter your email address.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return { valid: false, error: "That email address doesn't look right." };
  }
  return { valid: true };
}

/**
 * Validate a password. `requireLength` should be true for account creation and
 * false for sign-in, where an existing short password must still be accepted.
 */
export function validatePassword(
  password: string,
  requireLength: boolean,
): { valid: boolean; error?: string } {
  if (!password) {
    return { valid: false, error: 'Enter your password to continue.' };
  }
  if (requireLength && password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      error: `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`,
    };
  }
  return { valid: true };
}
