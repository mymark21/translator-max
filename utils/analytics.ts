declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    umami?: {
      track: (event: string, data?: Record<string, unknown>) => void;
    };
  }
}

export function track(event: string, props?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', event, props);
    }
    if (window.umami && typeof window.umami.track === 'function') {
      window.umami.track(event, props);
    }
  } catch {
    // Silently ignore analytics failures
  }
}
