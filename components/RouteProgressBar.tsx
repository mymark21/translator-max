'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Ultra-lightweight 2px top progress bar for client-side navigations.
 *
 * Design goals:
 * - ZERO flash on instant static navigations: the bar waits 120ms before
 *   becoming visible, so commits faster than that never paint anything.
 * - Only uses `usePathname()` (never `useSearchParams()`), so it does not
 *   force dynamic rendering or require a Suspense boundary.
 * - Once visible, creeps to 85% then completes to 100% + fades on commit.
 */
const SHOW_DELAY_MS = 120;
const TRICKLE_INTERVAL_MS = 180;
const MAX_VISIBLE_MS = 6000;
const COMPLETE_MS = 180;
const FADE_MS = 220;

export default function RouteProgressBar() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  const lastPathnameRef = useRef(pathname);
  const showTimerRef = useRef<number | null>(null);
  const trickleTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const pendingRef = useRef(false);
  const shownRef = useRef(false);

  const clearAllTimers = useCallback(() => {
    if (showTimerRef.current !== null) {
      window.clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const finish = useCallback(() => {
    pendingRef.current = false;
    if (!shownRef.current) {
      // Hidden path (navigation committed before 120ms): silently cancel.
      clearAllTimers();
      return;
    }
    clearAllTimers();
    setFading(false);
    setProgress(100);
    fadeTimerRef.current = window.setTimeout(() => {
      fadeTimerRef.current = null;
      setFading(true);
      resetTimerRef.current = window.setTimeout(() => {
        resetTimerRef.current = null;
        shownRef.current = false;
        setVisible(false);
        setProgress(0);
        setFading(false);
      }, COMPLETE_MS);
    }, FADE_MS);
  }, [clearAllTimers]);

  // Start on internal anchor click.
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target as Element | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.hasAttribute('download')) return;
      if (anchor.target && anchor.target !== '_self') return;

      const hrefAttr = anchor.getAttribute('href');
      if (!hrefAttr || hrefAttr.startsWith('#')) return;
      if (hrefAttr.startsWith('mailto:') || hrefAttr.startsWith('tel:')) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;
      // Skip every navigation that won't change `pathname` (same-page hash links,
      // query-only changes like ?page=2, same URL): completion only fires on
      // `usePathname()` change, so tracking these would leave the bar stuck.
      if (url.pathname === window.location.pathname) {
        return;
      }

      // Already tracking a pending navigation — leave it alone.
      if (pendingRef.current || shownRef.current) return;

      pendingRef.current = true;

      showTimerRef.current = window.setTimeout(() => {
        showTimerRef.current = null;
        if (!pendingRef.current) return;
        shownRef.current = true;
        setFading(false);
        setProgress(12);
        setVisible(true);

        trickleTimerRef.current = window.setInterval(() => {
          setProgress((prev) => {
            if (prev >= 85) return prev;
            // Ease toward 85% with diminishing increments.
            const remaining = 85 - prev;
            return prev + Math.max(0.75, remaining * 0.12);
          });
        }, TRICKLE_INTERVAL_MS);

        safetyTimerRef.current = window.setTimeout(() => {
          safetyTimerRef.current = null;
          finish();
        }, MAX_VISIBLE_MS);
      }, SHOW_DELAY_MS);
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [finish]);

  // Complete when the route commits.
  useEffect(() => {
    if (lastPathnameRef.current === pathname) return;
    lastPathnameRef.current = pathname;
    finish();
  }, [pathname, finish]);

  // Browser back/forward (popstate) can change route without our anchor listener;
  // finish any tracked bar when the browser navigates.
  useEffect(() => {
    const handlePopState = () => {
      if (pendingRef.current || shownRef.current) finish();
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [finish]);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      clearAllTimers();
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    };
  }, [clearAllTimers]);

  return (
    <div
      aria-hidden="true"
      className={`fixed top-0 left-0 right-0 z-50 h-0.5 pointer-events-none overflow-hidden transition-opacity duration-200 ${
        visible && !fading ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        className="h-full bg-indigo-600"
        style={{
          width: `${Math.min(100, Math.max(0, progress))}%`,
          transition:
            progress >= 100 || progress <= 12
              ? `width ${COMPLETE_MS}ms ease-out`
              : 'width 180ms ease-out',
        }}
      />
    </div>
  );
}
