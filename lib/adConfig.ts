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
    // Mirror of the right-hand 300x600 rail (TRANSLATOR_DESKTOP_SIDEBAR).
    // Intentionally empty string: causes AdSlot to render a dashed placeholder box
    // for layout acceptance until a dedicated unit is created.
    // TODO: create a dedicated 300x600 ad unit in AdSense console and fill its id here.
    TRANSLATOR_DESKTOP_SIDEBAR_LEFT: "",
    TRANSLATOR_DESKTOP_SIDEBAR: "2031576970",
    TRANSLATOR_BEFORE_TOOL: "6538807359",
    TRANSLATOR_AFTER_TOOL: "6538807359",
    // Temporary: reuses the existing horizontal unit so the slot ships live.
    // TODO: replace with the dedicated 970x90 ad unit id once created.
    TRANSLATOR_BETWEEN_TOOL_COMMENTS: "6538807359",
    HOME_AFTER_TOOL: "7092331965",
  },
  ENABLE_MOCK: process.env.NODE_ENV === "development",
} as const;

export type AdSlotName = keyof typeof AD_CONFIG.SLOTS;

export default AD_CONFIG;
