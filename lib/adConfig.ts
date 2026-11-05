export type AdProvider = "adsense" | "mediavine";

/**
 * Build-time switch between the two ad providers.
 *
 * Mediavine requires exclusive control of the site's programmatic inventory
 * (its onboarding explicitly blocks verification when other ad code is
 * present), so the two providers must never run on the same domain at the
 * same time. Set NEXT_PUBLIC_AD_PROVIDER=adsense to roll back.
 */
const configuredProvider = process.env.NEXT_PUBLIC_AD_PROVIDER;
export const AD_PROVIDER: AdProvider =
  configuredProvider === "adsense" || configuredProvider === "mediavine"
    ? configuredProvider
    : "mediavine";

export const AD_CONFIG = {
  PROVIDER: AD_PROVIDER,
  /**
   * Set client-side once the subscription check confirms an active Pro plan,
   * so the server-rendered layout can omit the site-wide Mediavine wrapper
   * from the very first byte on later visits. Not httpOnly: the client must be
   * able to set/clear it when the Pro status changes.
   */
  PRO_COOKIE_NAME: "tm_pro",
  // Mediavine Journey onboarding identifiers for translatormax.com.
  MEDIAVINE_SITE_ID: "65d87b6a-0310-4d97-b426-9ff94cdc950f",
  MEDIAVINE_SCRIPT_SRC:
    "https://scripts.scriptwrapper.com/tags/65d87b6a-0310-4d97-b426-9ff94cdc950f.js",
  MEDIAVINE_ADS_TXT_URL:
    "https://adstxt.mediavine.com/sites/65d87b6a-0310-4d97-b426-9ff94cdc950f/ads.txt",
  CLIENT_ID: "ca-pub-8051200444440795",
  /**
   * Slot naming and reuse conventions:
   * A physical placement should ideally correspond to an independent ad unit id
   * to facilitate per-placement CTR / eCPM analysis in the AdSense console.
   * Currently, BEFORE_TOOL / AFTER_TOOL / BETWEEN_TOOL_COMMENTS intentionally
   * share the same ad unit id as a temporary state.
   */
  SLOTS: {
    // Dedicated 300x600 unit in AdSense, mirroring the right-hand
    // translator_desktop_sidebar (2031576970). Uses an independent unit id
    // following the convention that each physical placement maps to its own unit.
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
  },
  ENABLE_MOCK: process.env.NODE_ENV === "development",
} as const;

export type AdSlotName = keyof typeof AD_CONFIG.SLOTS;

export default AD_CONFIG;
