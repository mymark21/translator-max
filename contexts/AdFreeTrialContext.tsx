'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';

export type TrialPhase = 'idle' | 'trial' | 'ended';

export interface AdFreeTrialContextType {
  phase: TrialPhase;
  secondsLeft: number;
  adFree: boolean;
  startTrial: () => void;
}

export const AD_FREE_TRIAL_USED_KEY = 'ad_free_trial_used';

const AdFreeTrialContext = createContext<AdFreeTrialContextType | undefined>(undefined);

export function AdFreeTrialProvider({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<TrialPhase>('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(10);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer]);

  // Route change: only route change resets phase back to idle
  const pathname = usePathname();
  const prevPathnameRef = useRef<string | null>(null);

  useEffect(() => {
    if (prevPathnameRef.current === null) {
      prevPathnameRef.current = pathname;
      return;
    }
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      clearTimer();
      setPhase('idle');
      setSecondsLeft(10);
    }
  }, [pathname, clearTimer]);

  const startTrial = useCallback(() => {
    clearTimer();

    try {
      sessionStorage.setItem(AD_FREE_TRIAL_USED_KEY, 'true');
    } catch {
      // ignore storage access issues in restricted environments
    }

    setPhase('trial');
    setSecondsLeft(10);

    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearTimer();
          setPhase('ended');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [clearTimer]);

  const adFree = phase !== 'idle';

  const value = useMemo<AdFreeTrialContextType>(
    () => ({
      phase,
      secondsLeft,
      adFree,
      startTrial,
    }),
    [phase, secondsLeft, adFree, startTrial]
  );

  return (
    <AdFreeTrialContext.Provider value={value}>
      {children}
    </AdFreeTrialContext.Provider>
  );
}

export function useAdFreeTrial(): AdFreeTrialContextType {
  const context = useContext(AdFreeTrialContext);
  if (!context) {
    throw new Error('useAdFreeTrial must be used within an AdFreeTrialProvider');
  }
  return context;
}
