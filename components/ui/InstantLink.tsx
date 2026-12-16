'use client';

import Link, { type LinkProps } from 'next/link';
import { useRouter } from 'next/navigation';
import {
  forwardRef,
  useCallback,
  type AnchorHTMLAttributes,
  type PointerEvent,
  type TouchEvent,
} from 'react';

export type InstantLinkProps = LinkProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps>;

const MAX_PREFETCHED = 200;
const prefetchedHrefs = new Set<string>();
const EXTERNAL_HREF_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

function rememberPrefetch(href: string): boolean {
  if (prefetchedHrefs.has(href)) return false;
  prefetchedHrefs.add(href);
  if (prefetchedHrefs.size > MAX_PREFETCHED) {
    const oldest = prefetchedHrefs.values().next().value;
    if (oldest !== undefined) {
      prefetchedHrefs.delete(oldest);
    }
  }
  return true;
}

/**
 * Drop-in `next/link` wrapper that prefetches immediately on pointer enter or
 * touch start, in addition to Next's viewport prefetching.
 */
export const InstantLink = forwardRef<HTMLAnchorElement, InstantLinkProps>(
  function InstantLink(
    { href, onPointerEnter, onTouchStart, ...rest },
    ref,
  ) {
    const router = useRouter();

    const prefetch = useCallback(() => {
      if (typeof href !== 'string') return;
      // Ignore hash-only links and external schemes/protocol-relative URLs.
      if (!href || href.startsWith('#') || EXTERNAL_HREF_RE.test(href)) return;

      const key = href.split('#')[0];
      if (!key) return;
      if (!rememberPrefetch(key)) return;

      try {
        router.prefetch(key);
      } catch {
        // Prefetch is a progressive enhancement; ignore router failures.
      }
    }, [href, router]);

    const handlePointerEnter = useCallback(
      (event: PointerEvent<HTMLAnchorElement>) => {
        prefetch();
        onPointerEnter?.(event);
      },
      [prefetch, onPointerEnter],
    );

    const handleTouchStart = useCallback(
      (event: TouchEvent<HTMLAnchorElement>) => {
        prefetch();
        onTouchStart?.(event);
      },
      [prefetch, onTouchStart],
    );

    return (
      <Link
        ref={ref}
        href={href}
        onPointerEnter={handlePointerEnter}
        onTouchStart={handleTouchStart}
        {...rest}
      />
    );
  },
);

export default InstantLink;
