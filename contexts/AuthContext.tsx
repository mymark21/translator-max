'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { getAuthClient } from '../lib/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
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

  const code =
    typeof error === 'object' && error && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  return code === 'auth/unauthorized-domain';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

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

  const signInWithGoogle = async () => {
    try {
      const localhostUrl = getLocalhostAuthUrl();
      if (localhostUrl) {
        window.location.replace(localhostUrl);
        return;
      }

      const a = getAuthClient();
      if (!a) return;
      const provider = new GoogleAuthProvider();
      await signInWithPopup(a, provider);
    } catch (error) {
      if (shouldRedirectToLocalhost(error)) {
        const localhostUrl = getLocalhostAuthUrl();
        if (localhostUrl) {
          window.location.replace(localhostUrl);
          return;
        }
      }
      console.error('Error signing in with Google', error);
    }
  };

  const logout = async () => {
    try {
      const a = getAuthClient();
      if (!a) return;
      await signOut(a);
    } catch (error) {
      console.error('Error signing out', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, logout }}>
      {children}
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
