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

export async function guardTranslation(
  text: unknown,
  idToken: unknown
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

  let quota: QuotaSnapshot | null = null;
  if (isMeteredTier(identity.tier)) {
    const userKey =
      identity.userKey ||
      (identity.uid ? usageKeyForUser(identity.uid) : 'unknown');
    quota = await consumeQuota(userKey, identity.tier, text.length);

    if (!quota.allowed) {
      const error = quota.reason || 'HOURLY_LIMIT';
      const body: Record<string, unknown> = {
        error,
        tier: identity.tier,
        limit: quota.limit ?? rateLimitForTier(identity.tier),
        used: quota.used ?? rateLimitForTier(identity.tier),
        remaining: quota.remaining ?? 0,
        resetAt: quota.resetAt || new Date().toISOString(),
        monthlyUsed: quota.monthlyUsed ?? 0,
        monthlyLimit: quota.monthlyLimit ?? MONTHLY_CHARS_BY_TIER[identity.tier],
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
