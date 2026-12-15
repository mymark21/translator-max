import { createHash } from 'crypto';
import {
  UserTier,
  MAX_CHARS_BY_TIER,
  HOURLY_LIMIT_BY_TIER,
  MONTHLY_CHARS_BY_TIER,
  isMeteredTier,
  rateLimitForTier,
  rateWindowForTier,
  usageKeyForUser,
} from './proPlan';
import { verifyFirebaseIdToken, isVerifiedIdentity } from './firebaseVerify';
import { isUserPro } from './subscriptionStore';
import {
  QuotaSnapshot,
  consumeQuota,
  releaseQuota,
} from './usageQuota';

export interface TranslationIdentity {
  tier: UserTier;
  uid?: string;
  email?: string;
  userKey?: string;
}

export type GuardOutcome =
  | {
      ok: false;
      response: Response;
    }
  | {
      ok: true;
      identity: TranslationIdentity;
      quota: QuotaSnapshot | null;
      headers: Record<string, string>;
    };

export async function resolveIdentity(
  idToken: unknown
): Promise<TranslationIdentity> {
  if (!idToken || typeof idToken !== 'string') {
    return { tier: 'guest' };
  }

  const verified = await verifyFirebaseIdToken(idToken);
  if (!verified) {
    return { tier: 'guest' };
  }

  if (!isVerifiedIdentity(verified)) {
    return { tier: 'guest' };
  }

  const isPro = await isUserPro({ userId: verified.uid, email: verified.email });
  const tier: UserTier = isPro ? 'pro' : 'verified';

  return {
    tier,
    uid: verified.uid,
    email: verified.email,
    userKey: usageKeyForUser(verified.uid),
  };
}

function buildSuccessHeaders(
  identity: TranslationIdentity,
  quota: QuotaSnapshot | null
): Record<string, string> {
  const isGuest = identity.tier === 'guest';
  const windowKind = rateWindowForTier(identity.tier);
  return {
    'x-tm-tier': identity.tier,
    'x-tm-max-chars': String(MAX_CHARS_BY_TIER[identity.tier]),
    'x-tm-rate-window': windowKind,
    'x-tm-hourly-limit':
      windowKind === 'hour' ? String(HOURLY_LIMIT_BY_TIER[identity.tier]) : '',
    'x-tm-daily-limit':
      windowKind === 'day' ? String(rateLimitForTier(identity.tier)) : '',
    'x-tm-hourly-remaining':
      windowKind === 'hour' && quota?.remaining != null ? String(quota.remaining) : '',
    'x-tm-hourly-used': quota?.used != null ? String(quota.used) : '',
    'x-tm-hourly-reset': quota?.resetAt || '',
    'x-tm-monthly-used':
      isGuest ? '' : quota?.monthlyUsed != null ? String(quota.monthlyUsed) : '',
    'x-tm-monthly-limit':
      isGuest
        ? ''
        : quota?.monthlyLimit != null
        ? String(quota.monthlyLimit)
        : String(MONTHLY_CHARS_BY_TIER[identity.tier]),
    'x-tm-quota-degraded': quota?.degraded ? '1' : '',
  };
}

export interface GuardTranslationOptions {
  /** Client IP from requestMeta.getClientIp(); used to meter guests. */
  clientIp?: string;
  /** Extra prompt characters that cost tokens (e.g. custom rules). */
  extraChars?: number;
}

/**
 * Normalize an IP for guest quota keys. IPv6 addresses are bucketed by /64 so
 * a visitor rotating the interface identifier in the same prefix does not get
 * a fresh quota every request.
 */
function normalizeIpForQuota(ip: string): string {
  const addr = (ip || 'unknown').trim().toLowerCase().split('%')[0];
  if (!addr.includes(':')) return addr;

  const [head, tail] = addr.split('::');
  const h = head ? head.split(':').filter(Boolean) : [];
  const t = tail !== undefined ? tail.split(':').filter(Boolean) : [];
  let groups: string[];
  if (tail !== undefined) {
    const fill = Math.max(0, 8 - h.length - t.length);
    groups = [...h, ...Array<string>(fill).fill('0'), ...t];
  } else {
    groups = h;
  }
  if (groups.length < 4) return addr;
  const prefix = groups
    .slice(0, 4)
    .map((g) => g.replace(/^0+(?=.)/, ''))
    .join(':');
  return `${prefix}::/64`;
}

export function guestUsageKeyForIp(ip: string): string {
  const normalized = normalizeIpForQuota(ip);
  const hash = createHash('sha256')
    .update(`guest:${normalized}`)
    .digest('hex')
    .slice(0, 32);
  return `g:${hash}`;
}

export async function guardTranslation(
  text: unknown,
  idToken: unknown,
  opts?: GuardTranslationOptions
): Promise<GuardOutcome> {
  if (typeof text !== 'string' || text.length === 0) {
    return {
      ok: false,
      response: new Response(JSON.stringify({ error: 'BAD_REQUEST' }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      }),
    };
  }

  const identity = await resolveIdentity(idToken);
  const maxChars = MAX_CHARS_BY_TIER[identity.tier];

  if (text.length > maxChars) {
    if (identity.tier !== 'pro') {
      return {
        ok: false,
        response: new Response(
          JSON.stringify({
            error: 'PRO_REQUIRED_LONG_TEXT',
            tier: identity.tier,
            maxChars,
            textLength: text.length,
            upgradeUrl: '/pricing',
          }),
          {
            status: 402,
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-store',
            },
          }
        ),
      };
    }

    return {
      ok: false,
      response: new Response(
        JSON.stringify({
          error: 'TEXT_TOO_LONG',
          tier: 'pro',
          maxChars,
          textLength: text.length,
        }),
        {
          status: 413,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
          },
        }
      ),
    };
  }

  const extraChars =
    typeof opts?.extraChars === 'number' &&
    Number.isFinite(opts.extraChars) &&
    opts.extraChars > 0
      ? Math.floor(opts.extraChars)
      : 0;
  const billableChars = text.length + extraChars;

  let quota: QuotaSnapshot | null = null;
  if (isMeteredTier(identity.tier)) {
    const userKey =
      identity.userKey ||
      (identity.uid ? usageKeyForUser(identity.uid) : 'unknown');
    quota = await consumeQuota(userKey, identity.tier, billableChars);
  } else if (identity.tier === 'guest') {
    // Guests used to be unmetered server-side, which let a bot spend tokens
    // without limit. Meter them in the same quota store under an IP-derived
    // key with the verified-tier allowance (60 req/hour, 1M chars/month).
    const ip =
      typeof opts?.clientIp === 'string' && opts.clientIp.trim()
        ? opts.clientIp.trim()
        : 'unknown';
    quota = await consumeQuota(guestUsageKeyForIp(ip), 'verified', billableChars);
  }

  if (quota && !quota.allowed) {
    const error = quota.reason || 'HOURLY_LIMIT';
    const body: Record<string, unknown> = {
      error,
      tier: identity.tier,
      limit: quota.limit ?? rateLimitForTier(identity.tier),
      used: quota.used ?? rateLimitForTier(identity.tier),
      remaining: quota.remaining ?? 0,
      resetAt: quota.resetAt || new Date().toISOString(),
      monthlyUsed: quota.monthlyUsed ?? 0,
      monthlyLimit:
        quota.monthlyLimit ??
        (identity.tier === 'guest' ? 1_000_000 : MONTHLY_CHARS_BY_TIER[identity.tier]),
    };

    if (identity.tier === 'verified') {
      body.upgradeUrl = '/pricing';
    }

    return {
      ok: false,
      response: new Response(JSON.stringify(body), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      }),
    };
  }

  const headers = buildSuccessHeaders(identity, quota);

  return {
    ok: true,
    identity,
    quota,
    headers,
  };
}

export async function releaseQuotaForFailure(
  quota?: QuotaSnapshot | null
): Promise<void> {
  if (!quota || quota.degraded || typeof quota.eventId !== 'number') {
    return;
  }
  await releaseQuota(quota.eventId);
}
