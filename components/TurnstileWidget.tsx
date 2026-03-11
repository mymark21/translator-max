'use client';

import { useEffect, useState } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';

interface TurnstileWidgetProps {
  onSuccess: (token: string) => void;
  onError?: () => void;
  onExpire?: () => void;
}

export default function TurnstileWidget({ onSuccess, onError, onExpire }: TurnstileWidgetProps) {
  const [siteKey, setSiteKey] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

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
          setLoadError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError('Verification failed to load. Please refresh and try again.');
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

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500">
        Loading verification...
      </div>
    );
  }

  if (!siteKey || loadError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
        {loadError || 'Verification is unavailable right now.'}
      </div>
    );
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
        size: 'normal',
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
