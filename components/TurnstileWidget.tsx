'use client';

import { useEffect, useRef, useState } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';

interface TurnstileWidgetProps {
  onSuccess: (token: string) => void;
  onError?: (code?: string) => void;
  onExpire?: () => void;
}

/**
 * Turnstile challenge rendered as an always-visible widget so the user can see
 * the box they need to click before submitting. The widget renders inside a
 * closed shadow DOM, so token/error callbacks are the only reliable signal —
 * never probe the DOM.
 */
export default function TurnstileWidget({ onSuccess, onError, onExpire }: TurnstileWidgetProps) {
  const [siteKey, setSiteKey] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [renderNonce, setRenderNonce] = useState(0);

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

  const handleSuccess = (token: string) => {
    onSuccessRef.current(token);
  };

  const handleError = (code?: string) => {
    console.warn('[turnstile] error', code);
    onErrorRef.current?.(code);
  };

  const handleExpire = () => {
    // Expired token: re-mount the widget to fetch a fresh one instead of
    // leaving the user stuck on an error state.
    setRenderNonce((n) => n + 1);
    onExpireRef.current?.();
  };

  // Render nothing until the widget is ready so no placeholder box ever appears.
  if (isLoading || !siteKey) {
    return null;
  }

  return (
    <Turnstile
      key={`${siteKey}-${renderNonce}`}
      siteKey={siteKey}
      onSuccess={handleSuccess}
      onError={handleError}
      onExpire={handleExpire}
      options={{
        theme: 'light',
        size: 'flexible',
        appearance: 'always',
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
