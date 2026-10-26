'use client';

import { useEffect, useRef, useState } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';

interface TurnstileWidgetProps {
  onSuccess: (token: string) => void;
  onError?: (code?: string) => void;
  onExpire?: () => void;
}

/** Wait this long for a silent token before showing the widget for a click. */
const SILENT_TIMEOUT_MS = 8000;

/**
 * Turnstile challenge. Starts in `interaction-only` mode (the widget stays
 * hidden unless Cloudflare needs the user to interact) and falls back to an
 * always-visible widget exactly once if no token arrives within the timeout.
 * The widget renders inside a closed shadow DOM, so token/error callbacks are
 * the only reliable signal — never probe the DOM.
 */
export default function TurnstileWidget({ onSuccess, onError, onExpire }: TurnstileWidgetProps) {
  const [siteKey, setSiteKey] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [appearance, setAppearance] = useState<'interaction-only' | 'always'>('interaction-only');
  const [renderNonce, setRenderNonce] = useState(0);
  const [hasToken, setHasToken] = useState(false);

  // Keep the latest callbacks in refs so the config loader runs once and the
  // parent's inline arrow props don't re-trigger it on every render.
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const onExpireRef = useRef(onExpire);
  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;
  onExpireRef.current = onExpire;

  useEffect(() => {
    let cancelled = false;

    const loadConfig = async () => {
      try {
        const res = await fetch('/api/turnstile-config', { cache: 'no-store' });
        const data = (await res.json()) as { siteKey?: string; error?: string };

        if (!res.ok || !data.siteKey) {
          throw new Error(data.error || 'Failed to load verification config.');
        }

        if (!cancelled) {
          setSiteKey(data.siteKey);
        }
      } catch {
        if (!cancelled) {
          onErrorRef.current?.();
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadConfig();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fallback: if no token arrives while interaction-only is active, switch to
  // the always-visible widget once so the user can see and click it.
  useEffect(() => {
    if (isLoading || !siteKey || hasToken || appearance !== 'interaction-only') {
      return;
    }

    const timer = window.setTimeout(() => {
      setAppearance('always');
    }, SILENT_TIMEOUT_MS);

    return () => window.clearTimeout(timer);
  }, [isLoading, siteKey, hasToken, appearance]);

  const handleSuccess = (token: string) => {
    setHasToken(true);
    onSuccessRef.current(token);
  };

  const handleError = (code?: string) => {
    console.warn('[turnstile] error', code);
    onErrorRef.current?.(code);
  };

  const handleExpire = () => {
    // Expired token: re-mount the widget to fetch a fresh one instead of
    // leaving the user stuck on an error state.
    setHasToken(false);
    setRenderNonce((n) => n + 1);
    onExpireRef.current?.();
  };

  // Render nothing until the widget is ready so no placeholder box ever appears.
  if (isLoading || !siteKey) {
    return null;
  }

  return (
    <Turnstile
      key={`${siteKey}-${appearance}-${renderNonce}`}
      siteKey={siteKey}
      onSuccess={handleSuccess}
      onError={handleError}
      onExpire={handleExpire}
      options={{
        theme: 'light',
        size: 'flexible',
        appearance,
        retry: 'auto',
        refreshExpired: 'auto',
        refreshTimeout: 'auto',
      }}
      scriptOptions={{
        async: true,
        defer: true,
      }}
    />
  );
}
