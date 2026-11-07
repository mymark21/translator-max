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
