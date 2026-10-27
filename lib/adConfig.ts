export const AD_CONFIG = {
  CLIENT_ID: "ca-pub-8051200444440795",
  SLOTS: {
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
