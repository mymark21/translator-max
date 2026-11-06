export type UserTier = 'guest' | 'verified' | 'pro';

export const MAX_CHARS_BY_TIER: Record<UserTier, number> = {
  guest: 1500,
  verified: 1500,
  pro: 6000,
};

export const HOURLY_LIMIT_BY_TIER: Record<UserTier, number> = {
  // Guests never sign in, so this number is the whole first impression of the
  // product. 3/hour turned away search visitors before they had seen it work;
  // 10 keeps a normal session unblocked while still leaving a reason to verify.
  guest: 10,
  verified: 30,
  pro: 120,
};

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
