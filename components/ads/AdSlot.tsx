"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import AD_CONFIG, { AdSlotName } from "@/lib/adConfig";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { useAdFreeTrial } from "@/contexts/AdFreeTrialContext";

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
   * Force the slot to be skipped regardless of subscription state. Used by
   * Creator Privilege to strip ads off a Pro creator's custom translators.
   */
  suppressed?: boolean;
}

const DEFAULT_MIN_HEIGHT = 250;

// English-only by design (kept out of the locale files on purpose).
const REMOVE_ADS_LABEL = "Remove this ad forever";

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
  suppressed = false,
}: AdSlotProps) {
  const { isPro, loading: subscriptionLoading } = useSubscription();
  const { adFree } = useAdFreeTrial();
  const slotId = resolveSlot(slot);
  const pushed = useRef(false);

  // Pro users and explicitly-suppressed slots render nothing (zero DOM, zero placeholder).
  if (isPro || suppressed) {
    return null;
  }

  const isPlaceholder = AD_CONFIG.ENABLE_MOCK || !slotId || slotId === "";
  const resolvedMinHeight = toCssSize(minHeight);

  useEffect(() => {
    if (isPlaceholder || subscriptionLoading || adFree) return;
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
  }, [isPlaceholder, subscriptionLoading, adFree]);

  // While subscription status is loading, render same-height placeholder and do not push ads
  if (subscriptionLoading) {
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
            minHeight: resolvedMinHeight,
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        />
      </div>
    );
  }

  // During ad-free trial and after it ends on current page view, render placeholder without pushing or rendering ins
  if (adFree) {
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
            minHeight: resolvedMinHeight,
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: "100%",
              minHeight: resolvedMinHeight,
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
            Ad removed
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginTop: 16,
          }}
        >
          <Link
            href="/pricing"
            className="text-xs text-gray-500 hover:text-indigo-600 underline-offset-2 hover:underline whitespace-nowrap"
          >
            {REMOVE_ADS_LABEL} →
          </Link>
        </div>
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
          minHeight: resolvedMinHeight,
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
              width: "100%",
              minHeight: resolvedMinHeight,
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
              minHeight: resolvedMinHeight,
              width: "100%",
            }}
            data-ad-client={AD_CONFIG.CLIENT_ID}
            data-ad-slot={slotId}
            data-ad-format={format}
            data-full-width-responsive={responsive ? "true" : "false"}
          />
        )}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginTop: 16,
        }}
      >
        <Link
          href="/pricing"
          className="text-xs text-gray-500 hover:text-indigo-600 underline-offset-2 hover:underline whitespace-nowrap"
        >
          {REMOVE_ADS_LABEL} →
        </Link>
      </div>
    </div>
  );
}
