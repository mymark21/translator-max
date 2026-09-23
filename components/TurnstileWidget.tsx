'use client';

import { useEffect, useState } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';

interface TurnstileWidgetProps {
  onSuccess: (token: string) => void;
  onError?: () => void;
  onExpire?: () => void;
}

/**
 * Invisible Turnstile challenge. The widget renders no visible box (no 65px
 * rectangle) — it runs the challenge silently and reports a token via onSuccess.
 */
export default function TurnstileWidget({ onSuccess, onError, onExpire }: TurnstileWidgetProps) {
  const [siteKey, setSiteKey] = useState('');
  const [isLoading, setIsLoading] = useState(true);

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
          onError?.();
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
  }, [onError]);

  // Render nothing until the widget is ready so no placeholder box ever appears.
  if (isLoading || !siteKey) {
    return null;
  }

  return (
    <Turnstile
      key={siteKey}
      siteKey={siteKey}
      onSuccess={onSuccess}
      onError={onError}
      onExpire={onExpire}
      options={{
        theme: 'light',
        size: 'invisible',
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