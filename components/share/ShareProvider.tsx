'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { grantBonus, readGuestBonus } from '../../lib/shareBonus';
import ShareSheet from './ShareSheet';

interface ShareContextValue {
  /** Total share credits available in the current hour. */
  bonus: number;
  openShare: (options?: { context?: string }) => void;
  closeShare: () => void;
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
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<string | undefined>(undefined);
  const [bonus, setBonus] = useState(0);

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
    const token = user ? await getIdToken() : null;
    const total = await grantBonus(token);
    setBonus(total);
    return total;
  }, [user, getIdToken]);

  const openShare = useCallback((options?: { context?: string }) => {
    setContext(options?.context);
    setOpen(true);
  }, []);

  const closeShare = useCallback(() => setOpen(false), []);

  const value = useMemo(
    () => ({ bonus, openShare, closeShare, grantShare }),
    [bonus, openShare, closeShare, grantShare]
  );

  return (
    <ShareContext.Provider value={value}>
      {children}
      <ShareSheet
        open={open}
        context={context}
        bonus={bonus}
        onClose={closeShare}
        onShared={grantShare}
      />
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
      openShare: () => {},
      closeShare: () => {},
      grantShare: async () => 0,
    };
  }
  return ctx;
}
