import React from 'react';
import AdSlot from '@/components/ads/AdSlot';
import { AD_SIZES } from '@/lib/adConfig';
import type { AdSizeSet, AdSlotName } from '@/lib/adConfig';
import { cn } from '@/components/ui/cn';

export interface ToolPageLayoutProps {
  /** Breadcrumb, H1, concise subtitle, optional locale switcher. */
  header?: React.ReactNode;
  /** `'center'` for flagship/home tools, `'left'` for breadcrumb detail pages. */
  headerAlign?: 'center' | 'left';
  /** The primary translator workspace. */
  children: React.ReactNode;
  /** Optional single calm, centered ad strip between the header and the workspace. */
  beforeToolAd?: {
    slot: AdSlotName | string;
    sizes?: AdSizeSet;
    suppressed?: boolean;
  } | null;
  /**
   * Optional single calm, centered ad below the workspace. Default `null`;
   * translator pages use `beforeToolAd` instead to avoid sandwiching.
   */
  afterToolAd?: {
    slot: AdSlotName | string;
    sizes?: AdSizeSet;
    suppressed?: boolean;
  } | null;
  /** Optional below-the-fold sections. */
  belowFold?: React.ReactNode;
  className?: string;
  heroClassName?: string;
}

/**
 * Centered flagship page shell (no right sidebar ad rail).
 * Pure component — safe from both Server and Client Components.
 */
export function ToolPageLayout({
  header,
  headerAlign = 'center',
  children,
  beforeToolAd,
  afterToolAd,
  belowFold,
  className,
  heroClassName,
}: ToolPageLayoutProps) {
  return (
    <div className={cn('w-full', className)}>
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-10 sm:pb-12">
          {header ? (
            <header
              className={cn(
                beforeToolAd ? 'mb-3 sm:mb-4' : 'mb-6 sm:mb-7',
                headerAlign === 'center' ? 'text-center' : 'text-left',
                heroClassName,
              )}
            >
              {header}
            </header>
          ) : null}

          {beforeToolAd ? (
            <AdSlot
              slot={beforeToolAd.slot}
              sizes={beforeToolAd.sizes ?? AD_SIZES.TOP_STRIP}
              suppressed={beforeToolAd.suppressed}
              className="mb-5 sm:mb-6"
            />
          ) : null}

          {children}

          {afterToolAd ? (
            <AdSlot
              slot={afterToolAd.slot}
              sizes={afterToolAd.sizes}
              suppressed={afterToolAd.suppressed}
              className="mt-6 sm:mt-8"
            />
          ) : null}
        </div>
      </section>

      {belowFold ? <div className="w-full">{belowFold}</div> : null}
    </div>
  );
}

export default ToolPageLayout;
