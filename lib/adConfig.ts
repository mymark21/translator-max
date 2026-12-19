export interface AdDimensions {
  width: number;
  height: number;
}

export interface AdSizeSet {
  base: AdDimensions;
  md?: AdDimensions;
  lg?: AdDimensions;
  xl?: AdDimensions;
}

export const AD_CONFIG = {
  CLIENT_ID: "ca-pub-8051200444440795",
  /**
   * Slot naming and reuse conventions:
   * A physical placement should ideally correspond to an independent ad unit id
   * to facilitate per-placement CTR / eCPM analysis in the AdSense console.
   * Currently, BEFORE_TOOL / AFTER_TOOL / BETWEEN_TOOL_COMMENTS intentionally
   * share the same ad unit id as a temporary state.
   */
  SLOTS: {
    // Dedicated 300x600 unit in AdSense (kept in config for slot accounting;
    // left rail is retired to enforce the single-sticky-ad layout rule).
    TRANSLATOR_DESKTOP_SIDEBAR_LEFT: "9105429784",
    TRANSLATOR_DESKTOP_SIDEBAR: "2031576970",
    TRANSLATOR_BEFORE_TOOL: "6538807359",
    TRANSLATOR_AFTER_TOOL: "6538807359",
    // Temporary: reuses the existing horizontal unit so the slot ships live.
    // TODO: replace with the dedicated 970x90 ad unit id once created.
    TRANSLATOR_BETWEEN_TOOL_COMMENTS: "6538807359",
    HOME_AFTER_TOOL: "7092331965",
    // First-screen mobile unit: title block -> translator card. Served as a
    // 320x100 banner or a 300x250 rectangle depending on the page layout.
    // Temporary: reuses the horizontal unit until a dedicated unit is created;
    // TODO: replace with its own mobile-top ad unit id for per-placement RPM.
    MOBILE_TOP: "6538807359",
    // High-viewability below-the-fold in-content & directory placements mapped
    // to live responsive AdSense units. TODO: split into dedicated unit IDs in
    // the AdSense console for granular per-placement RPM tracking.
    HOME_MID_CONTENT: "7092331965",
    HOME_LOWER_CONTENT: "6538807359",
    LANG_IN_CONTENT: "7092331965",
    TRANSLATOR_IN_CONTENT: "6538807359",
    FILE_AFTER_WORKSPACE: "6538807359",
    DIRECTORY_AFTER_LIST: "7092331965",
  },
  ENABLE_MOCK: process.env.NODE_ENV === "development",
} as const;

export type AdSlotName = keyof typeof AD_CONFIG.SLOTS;

/**
 * Exact ad unit sizes per viewport width (official AdSense responsive pattern:
 * CSS sizes per breakpoint instead of data-ad-format="auto"). Keeping units on
 * fixed standard sizes stops Google from expanding slots into giant squares or
 * full-bleed banners that break the page layout or collide across devices.
 */
export const AD_SIZES = {
  /**
   * Top banner placed between page description and translator workspace:
   * 320x100 Large Mobile Banner on mobile/tablet (<1024px) for higher mobile RPM,
   * 728x90 leaderboard on desktop (1024-1279px), 970x90 large leaderboard on
   * wide desktop (>=1280px) for US/UK/CA/AU RPM.
   */
  TOP_STRIP: {
    base: { width: 320, height: 100 },
    lg: { width: 728, height: 90 },
    xl: { width: 970, height: 90 },
  },
  /** Mobile/tablet 300x250 medium rectangle, desktop (>=1024px) 728x90 leaderboard. */
  BANNER: {
    base: { width: 300, height: 250 },
    lg: { width: 728, height: 90 },
  },
  /** 300x250 medium rectangle on every viewport (never overflows laptop height). */
  RECTANGLE: {
    base: { width: 300, height: 250 },
  },
  /** 728x90 leaderboard for desktop-only placements. */
  LEADERBOARD: {
    base: { width: 728, height: 90 },
  },
} as const satisfies Record<string, AdSizeSet>;

export default AD_CONFIG;
