export const AD_CONFIG = {
  CLIENT_ID: "ca-pub-8051200444440795",
  SLOTS: {
    TRANSLATOR_DESKTOP_SIDEBAR: "1000000001",
    TRANSLATOR_AFTER_TOOL: "1000000002",
    HOME_AFTER_TOOL: "1000000003",
  },
  ENABLE_MOCK: process.env.NODE_ENV === "development",
} as const;

export type AdSlotName = keyof typeof AD_CONFIG.SLOTS;

export default AD_CONFIG;
