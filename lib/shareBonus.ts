/**
 * Share bonus bookkeeping on the client.
 *
 * Guests are not metered server-side (their hourly cap is a client-side gate),
 * so their credits live in localStorage. Signed-in members are metered by the
 * worker's D1 ledger, so the credit has to be granted there or the server
 * would keep rejecting translations the UI just promised.
 */

import { SHARE_BONUS_HOURLY_CAP, SHARE_BONUS_PER_SHARE } from './share';

const BONUS_KEY = 'tm:share-bonus';
const DAILY_KEY = 'tm:share-daily';

/** Sharing is a nudge, not a quota farm: three credited shares per day. */
export const DAILY_SHARE_LIMIT = 3;

interface DailyRecord {
  day: string;
  count: number;
}

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function readDaily(): DailyRecord {
  const empty: DailyRecord = { day: today(), count: 0 };
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as DailyRecord;
    if (!parsed || parsed.day !== empty.day) return empty;
    return { day: parsed.day, count: Number(parsed.count) || 0 };
  } catch {
    return empty;
  }
}

/** Credited shares left for today; 0 once the daily cap is used up. */
export function sharesLeftToday(): number {
  return Math.max(0, DAILY_SHARE_LIMIT - readDaily().count);
}

export function recordShareToday(): number {
  const current = readDaily();
  const count = current.count + 1;
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify({ day: today(), count }));
  } catch {
    // Storage blocked: the server-side hourly cap still bounds the bonus.
  }
  return Math.max(0, DAILY_SHARE_LIMIT - count);
}

interface BonusRecord {
  bucket: number;
  credits: number;
}

function currentBucket(): number {
  return Math.floor(Date.now() / 3_600_000);
}

function readRecord(): BonusRecord {
  const empty: BonusRecord = { bucket: currentBucket(), credits: 0 };
  try {
    const raw = localStorage.getItem(BONUS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as BonusRecord;
    if (!parsed || parsed.bucket !== empty.bucket) return empty;
    return { bucket: parsed.bucket, credits: Number(parsed.credits) || 0 };
  } catch {
    return empty;
  }
}

export function readGuestBonus(): number {
  return readRecord().credits;
}

export function grantGuestBonus(): number {
  const current = readRecord();
  const credits = Math.min(current.credits + SHARE_BONUS_PER_SHARE, SHARE_BONUS_HOURLY_CAP);
  try {
    localStorage.setItem(BONUS_KEY, JSON.stringify({ bucket: currentBucket(), credits }));
  } catch {
    // Storage unavailable: fall through with the freshly computed number.
  }
  return credits;
}

/**
 * Grant one share's worth of credits. Returns the total credits available for
 * the current hour (0 when the grant could not be recorded).
 */
export async function grantBonus(idToken?: string | null): Promise<number> {
  if (!idToken) return grantGuestBonus();

  try {
    const res = await fetch('/api/quota/bonus', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: '{}',
    });
    if (!res.ok) return 0;
    const data = (await res.json()) as { bonus?: number };
    return Number(data.bonus ?? 0);
  } catch {
    return 0;
  }
}
