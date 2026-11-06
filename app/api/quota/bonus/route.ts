import { NextRequest } from 'next/server';
import { usageKeyForUser } from '../../../../lib/proPlan';
import { resolveIdentity } from '../../../../lib/translationGuard';
import { creditQuotaBonus } from '../../../../lib/usageQuota';

export const runtime = 'nodejs';

/**
 * Grants one share's worth of extra translations to a signed-in member.
 *
 * Guests never reach this route: their quota is counted client-side, so they
 * are credited in localStorage instead. Sharing cannot be verified (anyone can
 * click), which is why the worker caps credits per hour instead of trusting
 * the caller.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  const idToken =
    authHeader && authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : null;

  const identity = await resolveIdentity(idToken);

  if (identity.tier === 'guest') {
    return new Response(JSON.stringify({ error: 'SIGN_IN_REQUIRED' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  const userKey =
    identity.userKey || (identity.uid ? usageKeyForUser(identity.uid) : 'unknown');

  const bonus = await creditQuotaBonus(userKey, identity.tier);

  return new Response(JSON.stringify({ bonus }), {
    status: bonus > 0 ? 200 : 503,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}
