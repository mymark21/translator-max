import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Lazily access Firebase on the client only. Avoids running at build/SSR time.
let cachedApp: FirebaseApp | null = null;
let cachedAnalytics: Analytics | null = null;

function isValidConfig(cfg: Record<string, any>): boolean {
  const required = [
    'apiKey',
    'authDomain',
    'projectId',
    'storageBucket',
    'messagingSenderId',
    'appId',
  ];
  return required.every((k) => {
    const v = cfg[k];
    return typeof v === 'string' && v.trim() !== '' && !/REPLACE_ME/i.test(v);
  });
}

export function getFirebaseApp(): FirebaseApp | null {
  if (typeof window === 'undefined') return null; // client-only
  if (!cachedApp) {
    if (!isValidConfig(firebaseConfig)) {
      // 避免在生产环境因缺少配置而报错导致应用崩溃
      console.error('[Firebase] Missing or invalid NEXT_PUBLIC_FIREBASE_* configuration. Auth is disabled.');
      return null;
    }
    cachedApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
  }
  return cachedApp;
}

export function getAuthClient(): Auth | null {
  const app = getFirebaseApp();
  return app ? getAuth(app) : null;
}

export async function getAnalyticsClient(): Promise<Analytics | null> {
  if (typeof window === 'undefined') return null;
  const app = getFirebaseApp();
  if (!app) return null;
  if (cachedAnalytics) return cachedAnalytics;
  const supported = await isSupported();
  cachedAnalytics = supported ? getAnalytics(app) : null;
  return cachedAnalytics;
}

export { firebaseConfig };
