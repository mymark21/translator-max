'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Turnstile } from '@marsidev/react-turnstile';

export type TurnstileStatus = 'loading' | 'idle' | 'verifying' | 'interactive' | 'ready' | 'expired' | 'error';

export interface TurnstileWidgetHandle {
  /** Throw away the current token and run a fresh challenge. Resolves with the new token, or null on failure. */
  refresh(): Promise<string | null>;
  /** Current token, or null. Synchronous. */
  getToken(): string | null;
}

export interface TurnstileWidgetProps {
  onSuccess?(token: string): void;
  onError?(code?: string): void;
  onStatusChange?(status: TurnstileStatus): void;
  /** Called once after mount with the imperative handle. Prefer this over ref when the
   *  component is imported through next/dynamic, which does not reliably forward refs. */
  onReady?(handle: TurnstileWidgetHandle): void;
  /** @deprecated Expiry is communicated via onStatusChange('expired'); kept for backward compatibility */
  onExpire?(): void;
}

interface InFlightRefresh {
  promise: Promise<string | null>;
  resolve: (token: string | null) => void;
  timeoutId: ReturnType<typeof setTimeout>;
}

/**
 * Turnstile challenge rendered as an interaction-only widget.
 * The widget renders inside a closed shadow DOM, so token/error callbacks
 * are the only reliable signal — never probe the DOM.
 *
 * Deterministic lifecycle state machine:
 *
 *               mount
 *                 │
 *                 ▼
 *             [loading]
 *                 │  (fetch /api/turnstile-config)
 *        ┌────────┴────────┐
 *     failure           success
 *        ▼                 ▼
 *     [error]           [idle] ◄─────────────────┐
 *                          │                     │
 *                 ┌────────┴────────┐            │
 *              silent          interactive       │
 *                 ▼                 ▼            │ refresh()
 *            [verifying]      [interactive]      │
 *                 │                 │            │
 *                 │            afterInteract     │
 *                 │                 ▼            │
 *                 └───────────►[verifying]       │
 *                                   │            │
 *                          ┌────────┴────────┐   │
 *                       success           failure│
 *                          ▼                 ▼   │
 *                       [ready]           [error]┤
 *                          │                     │
 *                       onExpire                 │
 *                          ▼                     │
 *                      [expired] ────────────────┘
 *
 * All recovery is driven imperatively via `refresh()` on the forwarded ref handle.
 * Automatic retries and refreshes are disabled (`retry: 'never'`, `refreshExpired: 'manual'`)
 * to eliminate races between internal widget refreshes and parent component re-renders.
 */
const TurnstileWidget = forwardRef<TurnstileWidgetHandle, TurnstileWidgetProps>(
  function TurnstileWidget({ onSuccess, onError, onStatusChange, onReady, onExpire }, ref) {
    const [siteKey, setSiteKey] = useState('');
    const [renderNonce, setRenderNonce] = useState(0);

    const isMountedRef = useRef(true);
    const tokenRef = useRef<string | null>(null);
    const siteKeyRef = useRef<string>('');
    const configFailedRef = useRef(false);
    const currentStatusRef = useRef<TurnstileStatus | null>(null);
    const inFlightRefreshRef = useRef<InFlightRefresh | null>(null);

    // Keep the latest callbacks in refs so effects don't re-run when parents pass inline functions
    const onSuccessRef = useRef(onSuccess);
    const onErrorRef = useRef(onError);
    const onStatusChangeRef = useRef(onStatusChange);
    const onReadyRef = useRef(onReady);
    const onExpireRef = useRef(onExpire);
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
    onStatusChangeRef.current = onStatusChange;
    onReadyRef.current = onReady;
    onExpireRef.current = onExpire;

    const setStatus = useCallback((nextStatus: TurnstileStatus) => {
      if (!isMountedRef.current) return;
      if (currentStatusRef.current === nextStatus) return;
      currentStatusRef.current = nextStatus;
      onStatusChangeRef.current?.(nextStatus);
    }, []);

    const settleInFlightRefresh = useCallback((result: string | null) => {
      if (inFlightRefreshRef.current) {
        const { resolve, timeoutId } = inFlightRefreshRef.current;
        clearTimeout(timeoutId);
        inFlightRefreshRef.current = null;
        resolve(result);
      }
    }, []);

    // Settle in-flight refresh and cancel timeouts on unmount
    useEffect(() => {
      isMountedRef.current = true;
      return () => {
        isMountedRef.current = false;
        if (inFlightRefreshRef.current) {
          clearTimeout(inFlightRefreshRef.current.timeoutId);
          inFlightRefreshRef.current.resolve(null);
          inFlightRefreshRef.current = null;
        }
      };
    }, []);

    // Load Turnstile site key configuration once on mount
    useEffect(() => {
      setStatus('loading');
      let cancelled = false;

      const loadConfig = async () => {
        try {
          const res = await fetch('/api/turnstile-config', { cache: 'no-store' });
          const data = (await res.json()) as { siteKey?: string; error?: string };

          if (!res.ok || !data.siteKey) {
            throw new Error(data.error || 'Failed to load verification config.');
          }

          if (!cancelled && isMountedRef.current) {
            siteKeyRef.current = data.siteKey;
            setSiteKey(data.siteKey);
            setStatus('idle');
          }
        } catch {
          if (!cancelled && isMountedRef.current) {
            configFailedRef.current = true;
            setStatus('error');
            onErrorRef.current?.();
            settleInFlightRefresh(null);
          }
        }
      };

      loadConfig();

      return () => {
        cancelled = true;
      };
    }, [setStatus, settleInFlightRefresh]);

    const handleSuccess = useCallback(
      (token: string) => {
        tokenRef.current = token;
        setStatus('ready');
        onSuccessRef.current?.(token);
        settleInFlightRefresh(token);
      },
      [setStatus, settleInFlightRefresh]
    );

    const handleError = useCallback(
      (code?: string) => {
        tokenRef.current = null;
        setStatus('error');
        onErrorRef.current?.(code);
        settleInFlightRefresh(null);
      },
      [setStatus, settleInFlightRefresh]
    );

    const handleExpire = useCallback(() => {
      tokenRef.current = null;
      setStatus('expired');
      onExpireRef.current?.();
      settleInFlightRefresh(null);
    }, [setStatus, settleInFlightRefresh]);

    const handleBeforeInteractive = useCallback(() => {
      setStatus('interactive');
    }, [setStatus]);

    const handleAfterInteractive = useCallback(() => {
      setStatus('verifying');
    }, [setStatus]);

    const refresh = useCallback((): Promise<string | null> => {
      if (!isMountedRef.current || configFailedRef.current) {
        return Promise.resolve(null);
      }

      // Guard against concurrent calls: second call returns the same in-flight promise
      if (inFlightRefreshRef.current) {
        return inFlightRefreshRef.current.promise;
      }

      // Invalidate current token immediately
      tokenRef.current = null;

      let settlePromise!: (token: string | null) => void;
      const promise = new Promise<string | null>((resolve) => {
        settlePromise = resolve;
      });

      const timeoutId = setTimeout(() => {
        if (inFlightRefreshRef.current?.promise === promise) {
          inFlightRefreshRef.current = null;
          setStatus('error');
          settlePromise(null);
        }
      }, 15000);

      inFlightRefreshRef.current = {
        promise,
        resolve: settlePromise,
        timeoutId,
      };

      if (siteKeyRef.current) {
        setStatus('verifying');
        setRenderNonce((n) => n + 1);
      }

      return promise;
    }, [setStatus]);

    const getToken = useCallback((): string | null => {
      return tokenRef.current;
    }, []);

    useImperativeHandle(
      ref,
      (): TurnstileWidgetHandle => ({
        refresh,
        getToken,
      }),
      [refresh, getToken]
    );

    // Deliver the imperative handle through the explicit onReady prop once mounted
    useEffect(() => {
      onReadyRef.current?.({ refresh, getToken });
    }, [refresh, getToken]);

    // Render nothing while loading or while there is no site key
    if (!siteKey || currentStatusRef.current === 'loading') {
      return null;
    }

    return (
      <Turnstile
        key={`${siteKey}-${renderNonce}`}
        siteKey={siteKey}
        onSuccess={handleSuccess}
        onError={handleError}
        onExpire={handleExpire}
        onBeforeInteractive={handleBeforeInteractive}
        onAfterInteractive={handleAfterInteractive}
        options={{
          theme: 'light',
          size: 'flexible',
          appearance: 'interaction-only',
          retry: 'never',
          refreshExpired: 'manual',
          refreshTimeout: 'manual',
        }}
        scriptOptions={{
          async: true,
          defer: true,
        }}
      />
    );
  }
);

TurnstileWidget.displayName = 'TurnstileWidget';

export default TurnstileWidget;
export { TurnstileWidget };
