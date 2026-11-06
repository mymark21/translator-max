import { NextRequest } from 'next/server';
import {
  HOURLY_LIMIT_BY_TIER,
  MONTHLY_CHARS_BY_TIER,
  rateLimitForTier,
  rateWindowForTier,
  usageKeyForUser,
} from '../../../../lib/proPlan';
import { resolveIdentity } from '../../../../lib/translationGuard';
import { readQuota } from '../../../../lib/usageQuota';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const authHeader =
    req.headers.get('authorization') || req.headers.get('Authorization');
  let idToken: string | null = null;
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    idToken = authHeader.slice(7).trim();
  }
  if (!idToken) {
    const url = new URL(req.url);
    idToken = url.searchParams.get('idToken');
  }

  const identity = await resolveIdentity(idToken);

  if (identity.tier === 'guest') {
    return new Response(
      JSON.stringify({
        tier: 'guest',
        limit: HOURLY_LIMIT_BY_TIER.guest,
        clientCounted: true,
        remaining: null,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  const userKey =
    identity.userKey ||
    (identity.uid ? usageKeyForUser(identity.uid) : 'unknown');
  const quota = await readQuota(userKey, identity.tier);

  if (quota === null) {
    return new Response(
      JSON.stringify({
        tier: identity.tier,
        limit: rateLimitForTier(identity.tier),
        window: rateWindowForTier(identity.tier),
        degraded: true,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  return new Response(
    JSON.stringify({
      tier: identity.tier,
      limit: quota.limit ?? rateLimitForTier(identity.tier),
      window: quota.window ?? rateWindowForTier(identity.tier),
      used: quota.used ?? 0,
      remaining: quota.remaining ?? 0,
      resetAt: quota.resetAt || new Date().toISOString(),
      monthlyUsed: quota.monthlyUsed ?? 0,
      monthlyLimit: quota.monthlyLimit ?? MONTHLY_CHARS_BY_TIER[identity.tier],
      bonus: quota.bonus ?? 0,
      degraded: Boolean(quota.degraded),
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    }
  );
}
