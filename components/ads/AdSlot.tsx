"use client";

import { useEffect, useRef } from "react";
import AD_CONFIG, { AdSlotName } from "@/lib/adConfig";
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
  responsive?: boolean;
  /**
   * Hard-cap the rendered height. AdSense responsive units pick their own
   * creative height and `minHeight` is only a floor, so a 100px reservation
   * can still render a 390px square. Setting this renders the slot as a
   * fixed-size unit (no `data-ad-format` / `data-full-width-responsive`) so
   * AdSense only serves creatives that fit. Width stays fluid.
   */
  fixedHeight?: number | string;
  /**
   * Render the slot at a fixed width instead of filling its parent. Pair it
   * with `fixedHeight` for a standard creative size (e.g. 320x100) so AdSense
   * serves a matching creative and the height is exactly filled. The parent
   * stays full width and centers the slot.
   */
  fixedWidth?: number | string;
  /**
   * Force the slot to be skipped regardless of subscription state. Used by
   * Creator Privilege to strip ads off a Pro creator's custom translators.
   */
  suppressed?: boolean;
}

const DEFAULT_MIN_HEIGHT = 250;

function resolveSlot(slot: AdSlotName | string): string {
  const slots = AD_CONFIG.SLOTS as Record<string, string>;
  return slots[slot] ?? slot;
}

function toCssSize(value: number | string): string {
  return typeof value === "number" ? `${value}px` : value;
}

export default function AdSlot({
  slot,
  className = "",
  style,
  format = "auto",
  minHeight = DEFAULT_MIN_HEIGHT,
  responsive = true,
  fixedHeight,
  fixedWidth,
  suppressed = false,
}: AdSlotProps) {
  const { isPro, resolved } = useSubscription();
  const slotId = resolveSlot(slot);
  const pushed = useRef(false);
  const isAdSense = AD_CONFIG.PROVIDER === "adsense";

  const isPlaceholder = AD_CONFIG.ENABLE_MOCK || !slotId || slotId === "";
  const resolvedMinHeight = toCssSize(minHeight);
  const fixedHeightCss = fixedHeight != null ? toCssSize(fixedHeight) : undefined;
  const fixedWidthCss = fixedWidth != null ? toCssSize(fixedWidth) : undefined;
  const isFixedSize = fixedHeightCss != null || fixedWidthCss != null;
  const reservedHeight = fixedHeightCss ?? resolvedMinHeight;
  const slotWidth = fixedWidthCss ?? "100%";

  useEffect(() => {
    // Mediavine manages its own placements; AdSense units must not render or
    // push when the site is switched to the Mediavine wrapper.
    if (!isAdSense) return;
    // Pro users and suppressed slots never request ads; the early returns
    // below must stay *after* this hook to keep hook order stable.
    if (isPro || suppressed) return;
    if (isPlaceholder || !resolved) return;
    if (pushed.current) return;
    pushed.current = true;

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch (err) {
      if (process.env.NODE_ENV === "development") {
        console.warn("[AdSlot] AdSense push skipped:", err);
      }
    }
  }, [isAdSense, isPlaceholder, isPro, suppressed, resolved]);

  // Pro users and explicitly-suppressed slots render nothing (zero DOM, zero placeholder).
  // Kept below the hooks above so hook order stays stable across renders.
  if (!isAdSense || isPro || suppressed) {
    return null;
  }

  // Before subscription status is resolved, render same-height placeholder and do not push ads
  if (!resolved) {
    return (
      <div
        className={className}
        style={{
          width: "100%",
          ...style,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            minHeight: reservedHeight,
            height: fixedHeightCss,
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={className}
      style={{
        width: "100%",
        ...style,
      }}
    >
      <div
        style={{
          minHeight: reservedHeight,
          height: fixedHeightCss,
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isPlaceholder ? (
          <div
            aria-hidden="true"
            style={{
              width: slotWidth,
              minHeight: reservedHeight,
              height: fixedHeightCss,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px dashed #cbd5e1",
              borderRadius: 8,
              background: "#f8fafc",
              color: "#94a3b8",
              fontSize: 13,
              letterSpacing: 0.2,
              textAlign: "center",
              padding: "12px 16px",
            }}
          >
            AdSense Placement: {String(slot)}
          </div>
        ) : (
          <ins
            className="adsbygoogle"
            style={{
              display: "block",
              width: slotWidth,
              ...(fixedHeightCss
                ? { height: fixedHeightCss }
                : { minHeight: resolvedMinHeight }),
            }}
            data-ad-client={AD_CONFIG.CLIENT_ID}
            data-ad-slot={slotId}
            data-ad-format={isFixedSize ? undefined : format}
            data-full-width-responsive={
              isFixedSize ? undefined : responsive ? "true" : "false"
            }
          />
        )}
      </div>
    </div>
  );
}
