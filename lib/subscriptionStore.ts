import fs from 'fs';
import path from 'path';

export type SubscriptionStatus =
  | 'active'
  | 'canceled'
  | 'past_due'
  | 'expired'
  | 'inactive';

export interface SubscriptionRecord {
  userId?: string;
  email?: string;
  subscriptionId?: string;
  customerId?: string;
  productId?: string;
  status: SubscriptionStatus;
  currentPeriodEnd?: string | null;
  createdAt: string;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'subscriptions.json');
const D1_API_BASE =
  process.env.CLOUDFLARE_WORKER_API_BASE ||
  'https://translator-api.tangchijin.workers.dev';

let internalSecretWarned = false;
function getInternalSecret(): string | undefined {
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret && !internalSecretWarned) {
    console.warn(
      '[subscriptionStore] INTERNAL_API_SECRET is not configured; Cloudflare D1 requests will fail (401) and fall back to local cache'
    );
    internalSecretWarned = true;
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

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // ignore directory creation errors
  }
}

function readAll(): SubscriptionRecord[] {
  try {
    ensureDataDir();
    if (!fs.existsSync(DATA_FILE)) return [];
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    if (!raw.trim()) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as SubscriptionRecord[];
    if (parsed && Array.isArray((parsed as { subscriptions?: unknown }).subscriptions)) {
      return (parsed as { subscriptions: SubscriptionRecord[] }).subscriptions;
    }
    return [];
  } catch {
    return [];
  }
}

function writeAll(records: SubscriptionRecord[]): void {
  try {
    ensureDataDir();
    fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), 'utf-8');
  } catch {
    // ignore local write errors in readonly environments
  }
}

function matches(
  record: SubscriptionRecord,
  query: { userId?: string; email?: string }
): boolean {
  if (query.userId && record.userId === query.userId) return true;
  if (
    query.email &&
    record.email &&
    record.email.trim().toLowerCase() === query.email.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

function saveToLocalCache(
  record: Partial<SubscriptionRecord> & { status: string }
): SubscriptionRecord {
  const now = new Date().toISOString();
  const records = readAll();

  const existingIndex = records.findIndex((item) => {
    if (record.subscriptionId && item.subscriptionId === record.subscriptionId) {
      return true;
    }
    if (record.userId && item.userId === record.userId) return true;
    if (
      record.email &&
      item.email &&
      record.email.trim().toLowerCase() === item.email.trim().toLowerCase()
    ) {
      return true;
    }
    return false;
  });

  const existing = existingIndex >= 0 ? records[existingIndex] : undefined;

  const merged: SubscriptionRecord = {
    userId: record.userId ?? existing?.userId,
    email: record.email ?? existing?.email,
    subscriptionId: record.subscriptionId ?? existing?.subscriptionId,
    customerId: record.customerId ?? existing?.customerId,
    productId: record.productId ?? existing?.productId,
    status: (record.status as SubscriptionStatus) ?? existing?.status ?? 'inactive',
    currentPeriodEnd:
      record.currentPeriodEnd !== undefined
        ? record.currentPeriodEnd
        : existing?.currentPeriodEnd ?? null,
    createdAt: existing?.createdAt ?? record.createdAt ?? now,
    updatedAt: now,
  };

  if (existingIndex >= 0) {
    records[existingIndex] = merged;
  } else {
    records.push(merged);
  }

  writeAll(records);
  return merged;
}

export function getAllSubscriptions(): SubscriptionRecord[] {
  return readAll();
}

/**
 * Query subscription: primary source is Cloudflare D1 database.
 * Falls back to local filesystem store if network query fails.
 */
export async function getSubscription(query: {
  userId?: string;
  email?: string;
}): Promise<SubscriptionRecord | null> {
  if (!query || (!query.userId && !query.email)) return null;

  try {
    const params = new URLSearchParams();
    if (query.email) params.set('email', query.email.trim().toLowerCase());
    if (query.userId) params.set('userId', query.userId);

    const secret = getInternalSecret();
    const dispatcher = getFetchDispatcher();
    const res = await fetch(`${D1_API_BASE}/api/subscriptions/get?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(secret ? { 'x-internal-secret': secret } : {}),
      },
      cache: 'no-store',
      ...(dispatcher ? { dispatcher } : {}),
    } as any);

    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        data?: SubscriptionRecord | null;
      };
      if (data && data.success && data.data) {
        saveToLocalCache(data.data);
        return data.data;
      }
      if (data && data.success && data.data === null) {
        return null;
      }
    }
  } catch (err) {
    console.warn(
      '[subscriptionStore] Failed to query Cloudflare D1, falling back to local cache:',
      err
    );
  }

  const records = readAll();
  const found = records.find((record) => matches(record, query));
  return found || null;
}

/**
 * Save subscription: saves to local cache and persists to Cloudflare D1 database.
 */
export async function saveSubscription(
  record: Partial<SubscriptionRecord> & { status: string }
): Promise<SubscriptionRecord> {
  const localSaved = saveToLocalCache(record);

  try {
    const secret = getInternalSecret();
    const dispatcher = getFetchDispatcher();
    const res = await fetch(`${D1_API_BASE}/api/subscriptions/save`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(secret ? { 'x-internal-secret': secret } : {}),
      },
      body: JSON.stringify(record),
      ...(dispatcher ? { dispatcher } : {}),
    } as any);

    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        data?: SubscriptionRecord;
      };
      if (data && data.success && data.data) {
        saveToLocalCache(data.data);
        return data.data;
      }
    }
  } catch (err) {
    console.warn(
      '[subscriptionStore] Failed to persist subscription to Cloudflare D1, preserved in local cache:',
      err
    );
  }

  return localSaved;
}

export async function isUserPro(query: {
  userId?: string;
  email?: string;
}): Promise<boolean> {
  const record = await getSubscription(query);
  if (!record || record.status !== 'active') return false;

  if (record.currentPeriodEnd) {
    const periodEnd = new Date(record.currentPeriodEnd).getTime();
    if (!Number.isNaN(periodEnd) && periodEnd < Date.now()) {
      return false;
    }
  }

  return true;
}

const GIFT_PRODUCT_ID = 'gift_founder_pro_30d';

export interface GrantGiftProInput {
  userId?: string;
  email?: string;
  days?: number;
  giftCode?: string;
  note?: string;
}

export interface GrantGiftProResult {
  success: true;
  subscription: SubscriptionRecord;
  expiresAt: string;
}

export async function grantGiftPro({
  userId,
  email,
  days = 30,
  giftCode,
  note,
}: GrantGiftProInput): Promise<GrantGiftProResult> {
  const now = Date.now();
  const existing = await getSubscription({ userId, email });

  const existingIsActive =
    !!existing &&
    existing.status === 'active' &&
    (!existing.currentPeriodEnd ||
      new Date(existing.currentPeriodEnd).getTime() > now);

  let baseTime = now;
  if (existingIsActive && existing?.currentPeriodEnd) {
    const existingEnd = new Date(existing.currentPeriodEnd).getTime();
    if (!Number.isNaN(existingEnd) && existingEnd > now) {
      baseTime = existingEnd;
    }
  } else if (existingIsActive && !existing?.currentPeriodEnd && existing) {
    baseTime = new Date(existing.updatedAt || existing.createdAt || now).getTime();
    if (Number.isNaN(baseTime) || baseTime < now) baseTime = now;
  }

  const currentPeriodEnd = new Date(
    baseTime + days * 24 * 60 * 60 * 1000
  ).toISOString();

  const subscriptionId = `gift_${Math.random().toString(36).slice(2, 10)}`;

  const subscription = await saveSubscription({
    userId,
    email,
    subscriptionId,
    productId: GIFT_PRODUCT_ID,
    status: 'active',
    currentPeriodEnd,
  });

  void giftCode;
  void note;

  return { success: true, subscription, expiresAt: currentPeriodEnd };
}

export interface HasClaimedGiftInput {
  userId?: string;
  email?: string;
  giftCode?: string;
}

export async function hasClaimedGift({
  userId,
  email,
  giftCode,
}: HasClaimedGiftInput): Promise<{
  claimed: boolean;
  record: SubscriptionRecord | null;
}> {
  if (!userId && !email) return { claimed: false, record: null };

  const record = await getSubscription({ userId, email });
  if (!record || record.status !== 'active') return { claimed: false, record: null };

  const now = Date.now();
  const isGift =
    record.productId === GIFT_PRODUCT_ID ||
    (!!record.subscriptionId && record.subscriptionId.startsWith('gift_')) ||
    (!!giftCode && record.productId === giftCode);

  if (!isGift) return { claimed: false, record: null };

  if (record.currentPeriodEnd) {
    const end = new Date(record.currentPeriodEnd).getTime();
    if (!Number.isNaN(end) && end < now) return { claimed: false, record: null };
  }

  return { claimed: true, record };
}

export default {
  getAllSubscriptions,
  getSubscription,
  saveSubscription,
  isUserPro,
  grantGiftPro,
  hasClaimedGift,
};
