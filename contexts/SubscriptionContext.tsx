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
import { useAuth } from './AuthContext';
import { track } from '../utils/analytics';
import { AUTH_HINT_KEY, FREE_HINT_KEY, PRO_HINT_KEY, hasFreshFreeHint } from '../lib/adGuard';

interface SubscriptionContextType {
  /** Whether the currently signed-in user holds an active Translator Pro plan. */
  isPro: boolean;
  /** True while a subscription-status fetch is in flight. */
  loading: boolean;
  /** Whether the subscription status has completed its initial check. */
  resolved: boolean;
  /**
   * True when the last subscription-status fetch failed. Callers that serve
   * ads MUST treat this as "unknown" and stay ad-free: an errored check must
   * never turn a paying Pro user into an ad viewer.
   */
  statusError: boolean;
  /** Whether the global pricing modal should be visible. */
  pricingModalOpen: boolean;
  openPricingModal: () => void;
  closePricingModal: () => void;
  /** Re-fetch the subscription status for the current user. */
  refreshSubscription: () => Promise<void>;
  /**
   * True briefly after returning from a successful checkout
   * (`?payment=success`), used to surface a success message.
   */
  subscriptionSuccess: boolean;
  /** Dismiss the one-time success notice. */
  clearSubscriptionSuccess: () => void;
}

/**
 * Set immediately before the post-checkout reload so the "you're Pro" notice
 * survives it. The reload wipes React state and the `?payment=success` marker
 * is stripped from the URL first, so the flag is the only thing left to hang
 * the notice on — and it is consumed once, so the notice never repeats.
 */
const PAYMENT_SUCCESS_KEY = 'tm:payment-success';
export const PENDING_CHECKOUT_KEY = 'tm:pending_checkout';

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [isPro, setIsPro] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resolved, setResolved] = useState(false);
  const [statusError, setStatusError] = useState(false);
  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const [subscriptionSuccess, setSubscriptionSuccess] = useState(false);
  const checkoutTrackedRef = useRef(false);

  // Optimistically shield returning Pro members immediately on mount while Firebase
  // auth restores the session, preventing any transient ad slot / script load.
  // Returning signed-in free users with a fresh free hint skip the 2-4s Firebase +
  // /api/subscription/status wait (isPro stays false); refreshSubscription still
  // revalidates silently once auth restores.
  useEffect(() => {
    try {
      const hasProHint = window.localStorage.getItem(PRO_HINT_KEY) === '1';
      const hasAuthHint = window.localStorage.getItem(AUTH_HINT_KEY) === '1';
      if (hasProHint && hasAuthHint) {
        setIsPro(true);
      } else if (hasAuthHint && !hasProHint && hasFreshFreeHint()) {
        setResolved(true);
      }
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const openPricingModal = useCallback(() => setPricingModalOpen(true), []);
  const closePricingModal = useCallback(() => setPricingModalOpen(false), []);
  const clearSubscriptionSuccess = useCallback(() => setSubscriptionSuccess(false), []);

  const refreshSubscription = useCallback(async () => {
    // Wait for Firebase session restoration before marking returning members resolved,
    // avoiding a race where initial `user === null` falsely marks a Pro member as free.
    if (authLoading) {
      return;
    }

    // Guests are never Pro — but AuthProvider now initializes `loading` to false
    // and flips it to true right after mount when a returning session hint is
    // present. If the hint is still there and auth hasn't restored yet, wait
    // instead of wiping PRO_HINT_KEY / declaring this visitor a resolved guest,
    // otherwise a Pro member could briefly load ads on first paint.
    if (!user) {
      let hasAuthHint = false;
      try {
        hasAuthHint = window.localStorage.getItem(AUTH_HINT_KEY) === '1';
      } catch {
        hasAuthHint = false;
      }
      if (hasAuthHint) {
        return;
      }

      try {
        window.localStorage.removeItem(PRO_HINT_KEY);
        window.localStorage.removeItem(FREE_HINT_KEY);
      } catch {
        /* ignore storage errors */
      }
      setIsPro(false);
      setStatusError(false);
      setLoading(false);
      setResolved(true);
      return;
    }

    setLoading(true);
    try {
      const url =
        `/api/subscription/status?userId=${encodeURIComponent(user.uid)}` +
        `&email=${encodeURIComponent(user.email || '')}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Subscription status request failed (${res.status})`);
      }
      const data = (await res.json()) as { isPro?: boolean };
      const activePro = !!data.isPro;
      setIsPro(activePro);
      setStatusError(false);
      try {
        if (activePro) {
          window.localStorage.setItem(PRO_HINT_KEY, '1');
          window.localStorage.removeItem(FREE_HINT_KEY);
        } else {
          window.localStorage.removeItem(PRO_HINT_KEY);
          window.localStorage.setItem(FREE_HINT_KEY, JSON.stringify({ ts: Date.now() }));
        }
      } catch {
        /* ignore storage errors */
      }
    } catch (err) {
      // Fail-closed for ads: flag statusError so ads stay hidden if we cannot verify Pro state.
      if (process.env.NODE_ENV === 'development') {
        console.warn('[Subscription] Failed to fetch status:', err);
      }
      try {
        window.localStorage.removeItem(FREE_HINT_KEY);
      } catch {
        /* ignore storage errors */
      }
      setIsPro(false);
      setStatusError(true);
    } finally {
      setLoading(false);
      setResolved(true);
    }
  }, [user, authLoading]);

  // Refresh whenever the signed-in user (or their reference) changes.
  useEffect(() => {
    refreshSubscription();
  }, [refreshSubscription]);

  // Resume Pro checkout modal automatically right after guest signs in.
  useEffect(() => {
    if (!user || !resolved || isPro) return;
    try {
      if (window.sessionStorage.getItem(PENDING_CHECKOUT_KEY) === '1') {
        window.sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
        setPricingModalOpen(true);
      }
    } catch {
      /* ignore storage errors */
    }
  }, [user, resolved, isPro]);

  // Detect a successful checkout return (?payment=success).
  //
  // A hard reload is deliberate: unmounting the AdSense <script> does not
  // remove the Auto ads overlays it has already injected, and neither does
  // `router.refresh()`, so a freshly upgraded Pro user would keep staring at
  // the old anchor until their next navigation.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Consumed on read, so it can only fire once across reloads.
    let justUpgraded = false;
    try {
      justUpgraded = sessionStorage.getItem(PAYMENT_SUCCESS_KEY) === '1';
      if (justUpgraded) sessionStorage.removeItem(PAYMENT_SUCCESS_KEY);
    } catch {
      /* private mode or blocked storage */
    }

    const returning =
      new URLSearchParams(window.location.search).get('payment') === 'success';
    if (!returning && !justUpgraded) return;

    setSubscriptionSuccess(true);
    refreshSubscription();

    // Already reloaded once for this upgrade — never reload again.
    if (justUpgraded) return;

    if (!checkoutTrackedRef.current) {
      checkoutTrackedRef.current = true;
      track('checkout_success', { source: 'pricing_modal' });
    }

    // Strip the marker and raise the flag *before* reloading, otherwise the
    // reload lands on the same URL and this effect loops forever. If either
    // step throws we fall through without reloading — a lingering ad overlay
    // beats an infinite reload.
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('payment');
      window.history.replaceState({}, '', url.toString());
      sessionStorage.setItem(PAYMENT_SUCCESS_KEY, '1');
    } catch {
      return;
    }

    window.location.reload();
  }, [refreshSubscription]);

  const value = useMemo(
    () => ({
      isPro,
      loading,
      resolved,
      statusError,
      pricingModalOpen,
      openPricingModal,
      closePricingModal,
      refreshSubscription,
      subscriptionSuccess,
      clearSubscriptionSuccess,
    }),
    [
      isPro,
      loading,
      resolved,
      statusError,
      pricingModalOpen,
      openPricingModal,
      closePricingModal,
      refreshSubscription,
      subscriptionSuccess,
      clearSubscriptionSuccess,
    ],
  );

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
}

export function useSubscription(): SubscriptionContextType {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error('useSubscription must be used within a SubscriptionProvider');
  }
  return context;
}