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
