import { createRemoteJWKSet, jwtVerify } from 'jose';

export interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
  signInProvider?: string;
}

const FIREBASE_JWKS_URL = new URL(
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
);

// Module-level JWKS instance; jose internally caches keys and honors Cache-Control
const FIREBASE_JWKS = createRemoteJWKSet(FIREBASE_JWKS_URL);

export async function verifyFirebaseIdToken(
  token?: string | null
): Promise<VerifiedFirebaseUser | null> {
  if (!token || typeof token !== 'string') {
    return null;
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });

    const uid = typeof payload.sub === 'string' ? payload.sub : '';
    if (!uid) {
      return null;
    }

    const email = typeof payload.email === 'string' ? payload.email : undefined;
    const emailVerified = Boolean(payload.email_verified);
    const firebaseClaim = payload.firebase as { sign_in_provider?: string } | undefined;
    const signInProvider = firebaseClaim?.sign_in_provider;

    return {
      uid,
      email,
      emailVerified,
      signInProvider,
    };
  } catch (err: unknown) {
    // Never log the raw token to protect user credentials
    const message = err instanceof Error ? err.message : 'Unknown token verification error';
    console.warn('[firebaseVerify] ID token verification failed:', message);
    return null;
  }
}

export function isVerifiedIdentity(user?: VerifiedFirebaseUser | null): boolean {
  return Boolean(user && (user.emailVerified || user.signInProvider === 'google.com'));
}
