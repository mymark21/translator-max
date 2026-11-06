export type UserTier = 'guest' | 'verified' | 'pro';

export const MAX_CHARS_BY_TIER: Record<UserTier, number> = {
  guest: 1500,
  verified: 1500,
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
  guest: 500,
  verified: 500,
  pro: 8000,
};

export const MAX_OUTPUT_TOKENS_GENERIC_BY_TIER: Record<UserTier, number> = {
  guest: 1000,
  verified: 1000,
  pro: 8000,
};

export function isMeteredTier(tier: string | UserTier): tier is 'verified' | 'pro' {
  return tier === 'verified' || tier === 'pro';
}

export function usageKeyForUser(uid: string): string {
  return `u:${uid}`;
}
