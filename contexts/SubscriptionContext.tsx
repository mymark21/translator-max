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

interface SubscriptionContextType {
  /** Whether the currently signed-in user holds an active Translator Pro plan. */
  isPro: boolean;
  /** True while a subscription-status fetch is in flight. */
  loading: boolean;
  /** Whether the subscription status has completed its initial check. */
  resolved: boolean;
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

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [isPro, setIsPro] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resolved, setResolved] = useState(false);
  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const [subscriptionSuccess, setSubscriptionSuccess] = useState(false);
  const checkoutTrackedRef = useRef(false);

  const openPricingModal = useCallback(() => setPricingModalOpen(true), []);
  const closePricingModal = useCallback(() => setPricingModalOpen(false), []);
  const clearSubscriptionSuccess = useCallback(() => setSubscriptionSuccess(false), []);

  const refreshSubscription = useCallback(async () => {
    // Guests are never Pro.
    if (!user) {
      setIsPro(false);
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
      setIsPro(!!data.isPro);
    } catch (err) {
      // Treat any failure as "not Pro" rather than crashing the page.
      if (process.env.NODE_ENV === 'development') {
        console.warn('[Subscription] Failed to fetch status:', err);
      }
      setIsPro(false);
    } finally {
      setLoading(false);
      setResolved(true);
    }
  }, [user]);

  // Refresh whenever the signed-in user (or their reference) changes.
  useEffect(() => {
    refreshSubscription();
  }, [refreshSubscription]);

  // Detect a successful checkout return (?payment=success) and refresh status.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') !== 'success') return;

    setSubscriptionSuccess(true);
    if (!checkoutTrackedRef.current) {
      checkoutTrackedRef.current = true;
      track('checkout_success', { source: 'pricing_modal' });
    }
    refreshSubscription();

    // Clean the marker off the URL so a manual refresh doesn't re-trigger.
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('payment');
      window.history.replaceState({}, '', url.toString());
    } catch {
      /* ignore */
    }
  }, [refreshSubscription]);

  const value = useMemo(
    () => ({
      isPro,
      loading,
      resolved,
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