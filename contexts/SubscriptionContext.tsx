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
import AD_CONFIG from '@/lib/adConfig';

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

/**
 * Mediavine's wrapper is site-wide and cannot be scoped per user on the
 * client, so Pro status is mirrored into a first-party cookie that the
 * server-rendered layout reads to omit the wrapper from the HTML entirely.
 */
const PRO_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
/** One reload per tab session is enough to shed ads already injected. */
const PRO_AD_RELOAD_KEY = 'tm:mediavine-pro-reload';

function writeProCookie(isPro: boolean) {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = isPro
      ? `${AD_CONFIG.PRO_COOKIE_NAME}=1; path=/; max-age=${PRO_COOKIE_MAX_AGE}; SameSite=Lax`
      : `${AD_CONFIG.PRO_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  } catch {
    /* cookies blocked — ads stay on, nothing else breaks */
  }
}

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

  const openPricingModal = useCallback(() => setPricingModalOpen(true), []);
  const closePricingModal = useCallback(() => setPricingModalOpen(false), []);
  const clearSubscriptionSuccess = useCallback(() => setSubscriptionSuccess(false), []);

  const refreshSubscription = useCallback(async () => {
    // Guests are never Pro. Wait for Firebase to finish restoring the session
    // before treating a null user as final — clearing the Pro cookie during
    // that window would briefly re-enable ads on the next request.
    if (!user) {
      setIsPro(false);
      setStatusError(false);
      setLoading(false);
      setResolved(true);
      if (!authLoading) writeProCookie(false);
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
      setIsPro(!!data.isPro);
      setStatusError(false);
      // Keep the server-side ad gate in sync. A successful "not Pro" result
      // clears a stale cookie after a cancellation.
      writeProCookie(!!data.isPro);
    } catch (err) {
      // Treat any failure as "not Pro" for feature gating, but flag it so ad
      // code can stay dark instead of showing ads to a paying user.
      if (process.env.NODE_ENV === 'development') {
        console.warn('[Subscription] Failed to fetch status:', err);
      }
      setIsPro(false);
      setStatusError(true);
      // Leave the cookie untouched: we don't know the real status, and a
      // paying user keeping ad-free HTML is the safer failure mode.
    } finally {
      setLoading(false);
      setResolved(true);
    }
  }, [user, authLoading]);

  // Refresh whenever the signed-in user (or their reference) changes.
  useEffect(() => {
    refreshSubscription();
  }, [refreshSubscription]);

  // A Pro visitor whose document was still served with the Mediavine wrapper
  // (first visit after subscribing, a new device, or an expired cookie) may
  // already have ads injected — the script has no per-user off switch. Reload
  // once now that the Pro cookie is written, so the server can omit the
  // wrapper entirely. Bounded per tab session so blocked cookies can't loop.
  useEffect(() => {
    if (AD_CONFIG.PROVIDER !== 'mediavine' || !resolved || !isPro) return;
    if (typeof window === 'undefined') return;
    // Mediavine's onboarding probe loads this page in an iframe; never
    // interrupt it with a reload.
    if (new URLSearchParams(window.location.search).has('mvpverify')) return;
    if (!document.querySelector(`script[src*="${AD_CONFIG.MEDIAVINE_SITE_ID}"]`)) return;
    try {
      if (sessionStorage.getItem(PRO_AD_RELOAD_KEY) === '1') return;
      sessionStorage.setItem(PRO_AD_RELOAD_KEY, '1');
    } catch {
      return;
    }
    window.location.reload();
  }, [resolved, isPro]);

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

    // Already reloaded once for this upgrade — never reload again.
    if (justUpgraded) {
      refreshSubscription();
      return;
    }

    if (!checkoutTrackedRef.current) {
      checkoutTrackedRef.current = true;
      track('checkout_success', { source: 'pricing_modal' });
    }

    // Resolve the subscription *before* reloading: refreshSubscription writes
    // the Pro cookie that the server layout reads to omit the Mediavine
    // wrapper. Without the await, the reload wins the race and the freshly
    // upgraded user lands on an ad-bearing page.
    void (async () => {
      try {
        await refreshSubscription();
      } catch {
        /* refreshSubscription handles its own errors */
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
    })();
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