'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';
import {
  DEFAULT_SHARE_CONTEXT,
  defaultTemplateForPath,
  pageShareContext,
  pageShareUrl,
  SHARE_SITE_URL,
} from '../../lib/share';
import {
  DAILY_SHARE_LIMIT,
  grantBonus,
  readGuestBonus,
  recordShareToday,
  sharesLeftToday,
} from '../../lib/shareBonus';

const ShareSheet = dynamic(() => import('./ShareSheet'), { ssr: false });

interface ShareContextValue {
  /** Total share credits available in the current hour. */
  bonus: number;
  openShare: (options?: { context?: string }) => void;
  closeShare: () => void;
  /** Credited shares left today (max 3). */
  sharesLeft: number;
  /** Absolute URL of the page being shared. */
  shareUrl: string;
  /** Human label for that page, used by the {{context}} placeholder. */
  shareContext: string;
  /** Grant one share's worth of credits and return the new total. */
  grantShare: () => Promise<number>;
}

const ShareContext = createContext<ShareContextValue | null>(null);

/**
 * One sheet for the whole page: the navbar button, the prompt under a
 * translation and the "you hit the limit" panel all open the same dialog, so a
 * visitor never sees two competing share overlays.
 */
export function ShareProvider({ children }: { children: React.ReactNode }) {
  const { user, isVerifiedUser, getIdToken } = useAuth();
  const { isPro } = useSubscription();
  const pathname = usePathname();
  const shareUrl = useMemo(() => pageShareUrl(pathname), [pathname]);
  const [pageTitle, setPageTitle] = useState('');
  // The title only exists in the browser, and it is the most accurate label
  // for a blog post or a translator page. Client-side navigation updates it
  // after the route changes, so watch the head rather than sampling once.
  useEffect(() => {
    const sync = () => setPageTitle(document.title || '');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [pathname]);
  const shareContext = useMemo(
    () => pageShareContext(pageTitle, pathname),
    [pageTitle, pathname]
  );
  const defaultTemplate = useMemo(() => defaultTemplateForPath(pathname), [pathname]);
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<string | undefined>(undefined);
  const [bonus, setBonus] = useState(0);
  const [sharesLeft, setSharesLeft] = useState(DAILY_SHARE_LIMIT);

  useEffect(() => {
    setSharesLeft(sharesLeftToday());
  }, []);

  // Guests are gated client-side, so their credits can be read immediately.
  // Signed-in members need the hour's credits from the server.
  useEffect(() => {
    let cancelled = false;

    if (!user) {
      setBonus(readGuestBonus());
      return;
    }

    (async () => {
      try {
        const token = await getIdToken();
        if (!token) return;
        const res = await fetch('/api/usage/status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = (await res.json()) as { bonus?: number };
        if (!cancelled && typeof data.bonus === 'number') setBonus(data.bonus);
      } catch {
        // Status unavailable: the sheet still works, the server enforces the cap.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, isVerifiedUser, getIdToken]);

  const grantShare = useCallback(async () => {
    // Pro is metered on a rolling day, not by the hour, so extra hourly
    // credits would not change anything it can do — do not pretend otherwise.
    if (isPro) return 0;
    // Cap credits per day regardless of how many networks are clicked.
    if (sharesLeftToday() <= 0) {
      setSharesLeft(0);
      return bonus;
    }

    const token = user ? await getIdToken() : null;
    const total = await grantBonus(token);
    // Only a share that actually added credits counts against the day.
    if (total > bonus) {
      setSharesLeft(recordShareToday());
    }
    setBonus(total);
    return total;
  }, [user, getIdToken, bonus, isPro]);

  const openShare = useCallback((options?: { context?: string }) => {
    setContext(options?.context);
    setOpen(true);
  }, []);

  const closeShare = useCallback(() => setOpen(false), []);

  const value = useMemo(
    () => ({
      bonus: isPro ? 0 : bonus,
      sharesLeft,
      shareUrl,
      shareContext,
      openShare,
      closeShare,
      grantShare,
    }),
    [bonus, isPro, sharesLeft, shareUrl, shareContext, openShare, closeShare, grantShare]
  );

  return (
    <ShareContext.Provider value={value}>
      {children}
      {open ? (
        <ShareSheet
          open={open}
          context={context ?? shareContext}
          url={shareUrl}
          defaultTemplate={defaultTemplate}
          bonus={bonus}
          sharesLeft={sharesLeft}
          onClose={closeShare}
          onShared={grantShare}
        />
      ) : null}
    </ShareContext.Provider>
  );
}

export function useShare(): ShareContextValue {
  const ctx = useContext(ShareContext);
  if (!ctx) {
    // Components that render outside the provider (e.g. an isolated test)
    // should still be usable rather than throwing on a missing context.
    return {
      bonus: 0,
      sharesLeft: 0,
      shareUrl: SHARE_SITE_URL,
      shareContext: DEFAULT_SHARE_CONTEXT,
      openShare: () => {},
      closeShare: () => {},
      grantShare: async () => 0,
    };
  }
  return ctx;
}
