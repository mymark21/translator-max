import { UserTier } from './proPlan';

export interface QuotaSnapshot {
  allowed: boolean;
  degraded?: boolean;
  reason?: 'HOURLY_LIMIT' | 'DAILY_LIMIT' | 'MONTHLY_CHAR_LIMIT' | string;
  limit?: number;
  used?: number;
  remaining?: number;
  resetAt?: string;
  monthlyUsed?: number;
  monthlyLimit?: number;
  /** Window the count limit applies to: an hour for verified, a day for Pro. */
  window?: 'hour' | 'day';
  /** Extra translations granted for sharing in the current hour bucket. */
  bonus?: number;
  eventId?: number;
}

const API_BASE =
  process.env.CLOUDFLARE_WORKER_API_BASE ||
  'https://translator-api.tangchijin.workers.dev';

let secretMissingWarned = false;

function getInternalSecret(): string | null {
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret) {
    if (!secretMissingWarned) {
      console.warn(
        '[usageQuota] INTERNAL_API_SECRET is missing; running in degraded fail-open mode'
      );
      secretMissingWarned = true;
    }
    return null;
  }
  return secret;
}

function getFetchDispatcher() {
  const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
  if (!proxyUrl) return undefined;
  try {
    const { ProxyAgent } = require('undici');
    return new ProxyAgent(proxyUrl);
  } catch {
    return undefined;
  }
}

export async function consumeQuota(
  userKey: string,
  tier: 'verified' | 'pro' | UserTier,
  chars: number
): Promise<QuotaSnapshot> {
  const secret = getInternalSecret();
  if (!secret) {
    return { allowed: true, degraded: true };
  }

  const dispatcher = getFetchDispatcher();
  try {
    const res = await fetch(`${API_BASE}/api/usage/consume`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': secret,
      },
      body: JSON.stringify({ userKey, tier, chars }),
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
      ...(dispatcher ? { dispatcher } : {}),
    } as any);

    if (!res.ok) {
      console.warn(`[usageQuota] consumeQuota failed with status ${res.status}`);
      return { allowed: true, degraded: true };
    }

    const data = (await res.json()) as QuotaSnapshot;
    return data;
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unknown consumeQuota error';
    console.warn('[usageQuota] consumeQuota request error, failing open:', message);
    return { allowed: true, degraded: true };
  }
}

export async function readQuota(
  userKey: string,
  tier: 'verified' | 'pro' | UserTier
): Promise<QuotaSnapshot | null> {
  const secret = getInternalSecret();
  if (!secret) {
    return null;
  }

  const dispatcher = getFetchDispatcher();
  try {
    const url = `${API_BASE}/api/usage/status?userKey=${encodeURIComponent(userKey)}&tier=${encodeURIComponent(tier)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'x-internal-secret': secret,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
      ...(dispatcher ? { dispatcher } : {}),
    } as any);

    if (!res.ok) {
      console.warn(`[usageQuota] readQuota failed with status ${res.status}`);
      return null;
    }

    const data = (await res.json()) as QuotaSnapshot;
    return data;
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unknown readQuota error';
    console.warn('[usageQuota] readQuota request error:', message);
    return null;
  }
}

/**
 * Credits one share's worth of extra translations for the current hour.
 * Returns the hour's total credits, or 0 when the worker could not be reached.
 */
export async function creditQuotaBonus(
  userKey: string,
  tier: 'verified' | 'pro' | UserTier
): Promise<number> {
  const secret = getInternalSecret();
  if (!secret) {
    return 0;
  }

  const dispatcher = getFetchDispatcher();
  try {
    const res = await fetch(`${API_BASE}/api/usage/bonus`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': secret,
      },
      body: JSON.stringify({ userKey, tier }),
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
      ...(dispatcher ? { dispatcher } : {}),
    } as any);

    if (!res.ok) {
      console.warn(`[usageQuota] creditQuotaBonus failed with status ${res.status}`);
      return 0;
    }

    const data = (await res.json()) as { bonus?: number };
    return Number(data.bonus ?? 0);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unknown creditQuotaBonus error';
    console.warn('[usageQuota] creditQuotaBonus request error:', message);
    return 0;
  }
}

export async function releaseQuota(eventId?: number): Promise<void> {  if (typeof eventId !== 'number') {
    return;
  }

  const secret = getInternalSecret();
  if (!secret) {
    return;
  }

  const dispatcher = getFetchDispatcher();
  try {
    await fetch(`${API_BASE}/api/usage/release`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': secret,
      },
      body: JSON.stringify({ eventId }),
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
      ...(dispatcher ? { dispatcher } : {}),
    } as any);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unknown releaseQuota error';
    console.warn('[usageQuota] releaseQuota request error:', message);
  }
}
