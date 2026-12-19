"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import AD_CONFIG, { AdDimensions, AdSizeSet, AdSlotName } from "@/lib/adConfig";
import { shouldHideAdContainer, shouldMountAdUnit } from "@/lib/adGuard";
import { useSubscription } from "@/contexts/SubscriptionContext";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export interface AdSlotProps {
  slot: AdSlotName | string;
  className?: string;
  style?: React.CSSProperties;
  format?: string;
  minHeight?: number | string;
  minHeightClassName?: string;
  responsive?: boolean;
  /**
   * Lock the unit to exact standard sizes per viewport width. When provided,
   * AdSlot renders inline CSS media-query sizing and omits `data-ad-format` /
   * `data-full-width-responsive` (Google's official exact-size pattern), so the
   * ad can never expand into a giant square or full-width banner.
   */
  sizes?: AdSizeSet;
  /**
   * Force the slot to be skipped regardless of subscription state. Used by
   * Creator Privilege to strip ads off a Pro creator's custom translators.
   */
  suppressed?: boolean;
}

const DEFAULT_MIN_HEIGHT = 250;

// English-only by design (kept out of the locale files on purpose).
const REMOVE_ADS_LABEL = "Ad-free with Pro";

function resolveSlot(slot: AdSlotName | string): string {
  const slots = AD_CONFIG.SLOTS as Record<string, string>;
  return slots[slot] ?? slot;
}

function toCssSize(value: number | string): string {
  return typeof value === "number" ? `${value}px` : value;
}

function buildExactSizeCss(className: string, sizes: AdSizeSet): string {
  const dims = (size: AdDimensions) => `width:${size.width}px;height:${size.height}px;`;
  let css = `.${className}{${dims(sizes.base)}}`;
  if (sizes.md) css += `@media (min-width:768px){.${className}{${dims(sizes.md)}}}`;
  if (sizes.lg) css += `@media (min-width:1024px){.${className}{${dims(sizes.lg)}}}`;
  if (sizes.xl) css += `@media (min-width:1280px){.${className}{${dims(sizes.xl)}}}`;
  return css;
}

export default function AdSlot({
  slot,
  className = "",
  style,
  format = "auto",
  minHeight = DEFAULT_MIN_HEIGHT,
  minHeightClassName,
  responsive = true,
  sizes,
  suppressed = false,
}: AdSlotProps) {
  const { isPro, resolved, statusError, openPricingModal } = useSubscription();
  const slotId = resolveSlot(slot);
  const pushed = useRef(false);
  const [mountAdIns, setMountAdIns] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const insRef = useRef<HTMLModElement | null>(null);
  const reactId = useId();
  const exactClass = sizes
    ? `adsbygoogle_exact_${reactId.replace(/[^a-zA-Z0-9]/g, "")}`
    : null;

  const isPlaceholder = AD_CONFIG.ENABLE_MOCK || !slotId || slotId === "";
  const canMountUnit = shouldMountAdUnit({
    isPro,
    resolved,
    statusError,
    suppressed,
    isPlaceholder,
  });
  const hideContainer = shouldHideAdContainer({ isPro, statusError, suppressed });
  const resolvedMinHeight = toCssSize(minHeight);
  const minHeightStyle = sizes || minHeightClassName ? undefined : resolvedMinHeight;
  const exactSizeCss = sizes && exactClass ? buildExactSizeCss(exactClass, sizes) : null;

  useEffect(() => {
    if (!canMountUnit || mountAdIns) return;
    const el = containerRef.current;
    if (!el) return;

    let io: IntersectionObserver | null = null;
    let ro: ResizeObserver | null = null;

    const cleanup = () => {
      if (io) {
        io.disconnect();
        io = null;
      }
      if (ro) {
        ro.disconnect();
        ro = null;
      }
    };

    const activateIfVisible = () => {
      // Only mount <ins class="adsbygoogle"> once the slot has non-zero layout width,
      // preventing hidden responsive slots from consuming another slot's push() in DOM order.
      if (el.offsetWidth <= 0) return;
      cleanup();
      setMountAdIns(true);
    };

    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            activateIfVisible();
          }
        },
        { rootMargin: "80px" }
      );
      io.observe(el);
    } else {
      activateIfVisible();
    }

    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        if (el.offsetWidth > 0 && (typeof IntersectionObserver === "undefined" || el.getBoundingClientRect().top < window.innerHeight + 80)) {
          activateIfVisible();
        }
      });
      ro.observe(el);
    }

    return cleanup;
  }, [canMountUnit, mountAdIns]);

  useEffect(() => {
    if (!mountAdIns || !canMountUnit || pushed.current) return;
    if ((insRef.current?.offsetWidth ?? 0) <= 0) return;
    pushed.current = true;
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch (err) {
      if (process.env.NODE_ENV === "development") {
        console.warn("[AdSlot] AdSense push skipped:", err);
      }
    }
  }, [mountAdIns, canMountUnit]);

  // Pro users, errored subscription checks, and explicitly-suppressed slots render nothing (zero DOM).
  if (hideContainer) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      data-ad-placement={String(slot)}
      className={className}
      style={{
        width: "100%",
        maxWidth: "100%",
        overflow: "hidden",
        ...style,
      }}
    >
      {exactSizeCss && <style>{exactSizeCss}</style>}
      <div
        style={{
          width: exactClass ? "fit-content" : "100%",
          maxWidth: "100%",
          minWidth: 0,
          overflow: "hidden",
          margin: exactClass ? "0 auto" : undefined,
        }}
      >
        <div className="text-[10px] uppercase tracking-wider text-slate-400 text-center mb-1 select-none">
          Sponsored
        </div>
        {/* Single subtle frame wraps the ad unit and the separate remove link,
            avoiding nested double borders while keeping exact-size slots tightly fitted. */}
        <div
          className="rounded-xl border border-slate-200/60 bg-slate-50/50"
          style={{
            width: exactClass ? "fit-content" : "100%",
            maxWidth: "100%",
            overflow: "hidden",
            boxSizing: "border-box",
            // Tight 4px frame so a 320px mobile banner fits inside 360px phones
            // with `px-4` page padding without clipping.
            padding: 4,
          }}
        >
          <div
            className={exactClass ? undefined : minHeightClassName}
            style={{
              minHeight: exactClass ? undefined : minHeightStyle,
              width: exactClass ? "fit-content" : "100%",
              maxWidth: "100%",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {isPlaceholder ? (
              <div
                aria-hidden="true"
                className={exactClass ?? minHeightClassName}
                style={{
                  width: exactClass ? undefined : "100%",
                  minHeight: exactClass ? undefined : minHeightStyle,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px dashed #cbd5e1",
                  borderRadius: 6,
                  background: "#ffffff",
                  color: "#94a3b8",
                  fontSize: 12,
                  letterSpacing: 0.2,
                  textAlign: "center",
                  padding: "8px 12px",
                  boxSizing: "border-box",
                }}
              >
                AdSense: {String(slot)}
              </div>
            ) : canMountUnit && mountAdIns ? (
              <ins
                ref={insRef}
                className={
                  exactClass
                    ? `adsbygoogle ${exactClass}`
                    : minHeightClassName
                      ? `adsbygoogle ${minHeightClassName}`
                      : "adsbygoogle"
                }
                style={
                  exactClass
                    ? { display: "block", maxWidth: "100%", overflow: "hidden" }
                    : {
                        display: "block",
                        minHeight: minHeightStyle,
                        width: "100%",
                        maxWidth: "100%",
                        overflow: "hidden",
                      }
                }
                data-ad-client={AD_CONFIG.CLIENT_ID}
                data-ad-slot={slotId}
                data-ad-format={exactClass ? undefined : format}
                data-full-width-responsive={exactClass ? undefined : responsive ? "true" : "false"}
              />
            ) : (
              <div
                aria-hidden="true"
                className={exactClass ?? minHeightClassName}
                style={exactClass ? undefined : { width: "100%", minHeight: minHeightStyle }}
              />
            )}
          </div>

          {/* AdSense policy: the link sits on its own row below the ad, never
              overlapping the <ins> and never styled as part of the ad itself. */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: 6,
              paddingRight: 2,
            }}
          >
            <Link
              href="/pricing"
              onClick={(e) => {
                e.preventDefault();
                openPricingModal();
              }}
              className="text-[10px] text-slate-400 hover:text-indigo-600 transition-colors underline-offset-2 hover:underline whitespace-nowrap"
            >
              {REMOVE_ADS_LABEL}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
