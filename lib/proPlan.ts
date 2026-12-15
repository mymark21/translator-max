export type UserTier = 'guest' | 'verified' | 'pro';

export const MAX_CHARS_BY_TIER: Record<UserTier, number> = {
  // Guests get the same 3,000-character input as signed-in users. A hard wall
  // in the middle of a long document is the fastest way to lose a first-time
  // visitor; Pro is sold on volume (monthly chars), ads and big-batch runs.
  guest: 3000,
  verified: 3000,
  pro: 6000,
};

export const HOURLY_LIMIT_BY_TIER: Record<UserTier, number> = {
  // Guests never sign in, so this number is the whole first impression of the
  // product. They are gated client-side only, and a normal session — reading a
  // few pages, retrying a paragraph — should never hit the wall, so it sits at
  // the old signed-in allowance. Verifying still doubles it and adds the
  // monthly character allowance.
  guest: 60,
  verified: 60,
  // Pro has no hourly cap at all (0 = unmetered per hour); its allowance is the
  // rolling-day limit below, so a long editing session never gets interrupted.
  pro: 0,
};

/**
 * Rolling 24-hour cap for tiers that are not metered by the hour.
 * 0 = the tier has no daily cap.
 */
export const DAILY_LIMIT_BY_TIER: Record<UserTier, number> = {
  guest: 0,
  verified: 0,
  pro: 3_000,
};

/** Number of translations the tier may run per hour or per day. */
export function rateLimitForTier(tier: UserTier): number {
  return DAILY_LIMIT_BY_TIER[tier] || HOURLY_LIMIT_BY_TIER[tier];
}

/** Window the tier is metered over. */
export function rateWindowForTier(tier: UserTier): 'hour' | 'day' {
  return DAILY_LIMIT_BY_TIER[tier] > 0 ? 'day' : 'hour';
}

export const MONTHLY_CHARS_BY_TIER: Record<UserTier, number> = {
  guest: 0,
  verified: 1_000_000,
  pro: 4_000_000,
};

export const MAX_OUTPUT_TOKENS_BY_TIER: Record<UserTier, number> = {
  // 1,200 tokens is roughly the 3,000-character input ceiling, so a normal
  // translation finishes instead of being cut off mid-sentence. At 500 a
  // Chinese/Japanese output of 1,500 characters silently lost its tail.
  guest: 1200,
  verified: 1200,
  pro: 8000,
};

export const MAX_OUTPUT_TOKENS_GENERIC_BY_TIER: Record<UserTier, number> = {
  guest: 1200,
  verified: 1200,
  pro: 8000,
};

export function isMeteredTier(tier: string | UserTier): tier is 'verified' | 'pro' {
  return tier === 'verified' || tier === 'pro';
}

export function usageKeyForUser(uid: string): string {
  return `u:${uid}`;
}

/** PDF page allowances. Must mirror cloudflare-worker/translator-api/src/usage-config.ts PDF_LIMITS. */
export const PDF_FREE_PAGES_PER_DAY = 10;
export const PDF_PAGES_PER_DAY: Record<UserTier, number> = {
  guest: PDF_FREE_PAGES_PER_DAY,
  verified: PDF_FREE_PAGES_PER_DAY,
  pro: 50,
};

/**
 * @deprecated Attempt-based gating has been replaced by the daily page budget (PDF_FREE_PAGES_PER_DAY).
 * Retained for backward compatibility.
 */
export const PDF_FREE_ATTEMPTS_PER_DAY: Record<UserTier, number> = {
  guest: 0,
  verified: 0,
  pro: 0,
};

/**
 * @deprecated Replaced by daily page budget. In the new model, single-attempt page ceiling
 * matches the daily page ceiling for that tier.
 */
export const PDF_FREE_PAGES_PER_ATTEMPT = PDF_FREE_PAGES_PER_DAY;

/** How many pages this tier may send for translation in one attempt. 0 = no per-attempt cap. */
export function pdfPagesPerAttempt(tier: UserTier): number {
  return PDF_PAGES_PER_DAY[tier];
}

/** Daily PDF page limit for this tier. */
export function pdfPagesPerDay(tier: UserTier): number {
  return PDF_PAGES_PER_DAY[tier];
}

/**
 * @deprecated No longer used as gate. Daily page budget is used instead.
 * Returns 0 to indicate no attempt ceiling.
 */
export function pdfAttemptsPerDay(tier: UserTier): number {
  return 0;
}

/** TXT and Markdown file allowances per rolling day. Must mirror cloudflare-worker/translator-api/src/usage-config.ts. */
export const TEXT_FILES_PER_DAY = 10;
export const TEXT_FILES_PER_DAY_BY_TIER: Record<UserTier, number> = {
  guest: TEXT_FILES_PER_DAY,
  verified: TEXT_FILES_PER_DAY,
  pro: 0, // 0 = unmetered daily files for Pro
};

/** Number of text/markdown files this tier may translate per rolling 24-hour day (0 = unmetered). */
export function textFilesPerDay(tier: UserTier): number {
  return TEXT_FILES_PER_DAY_BY_TIER[tier];
}
