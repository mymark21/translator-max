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
  ensureDataDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), 'utf-8');
}

function matches(
  record: SubscriptionRecord,
  query: { userId?: string; email?: string }
): boolean {
  if (query.userId && record.userId === query.userId) return true;
  if (query.email && record.email === query.email) return true;
  return false;
}

export function getAllSubscriptions(): SubscriptionRecord[] {
  return readAll();
}

export function getSubscription(query: {
  userId?: string;
  email?: string;
}): SubscriptionRecord | null {
  if (!query || (!query.userId && !query.email)) return null;
  const records = readAll();
  const found = records.find((record) => matches(record, query));
  return found || null;
}

export function saveSubscription(
  record: Partial<SubscriptionRecord> & { status: string }
): SubscriptionRecord {
  const now = new Date().toISOString();
  const records = readAll();

  const existingIndex = records.findIndex((item) => {
    if (record.subscriptionId && item.subscriptionId === record.subscriptionId) {
      return true;
    }
    if (record.userId && item.userId === record.userId) return true;
    if (record.email && item.email === record.email) return true;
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

export function isUserPro(query: { userId?: string; email?: string }): boolean {
  const record = getSubscription(query);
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

export function grantGiftPro({
  userId,
  email,
  days = 30,
  giftCode,
  note,
}: GrantGiftProInput): GrantGiftProResult {
  const now = Date.now();
  const existing = getSubscription({ userId, email });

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

  const subscription = saveSubscription({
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

export function hasClaimedGift({
  userId,
  email,
  giftCode,
}: HasClaimedGiftInput): { claimed: boolean; record: SubscriptionRecord | null } {
  if (!userId && !email) return { claimed: false, record: null };

  const records = readAll();
  const now = Date.now();

  const match = records.find((record) => {
    if (!matches(record, { userId, email })) return false;
    if (record.status !== 'active') return false;

    const isGift =
      record.productId === GIFT_PRODUCT_ID ||
      (!!record.subscriptionId && record.subscriptionId.startsWith('gift_')) ||
      (!!giftCode && record.productId === giftCode);

    if (!isGift) return false;

    if (record.currentPeriodEnd) {
      const end = new Date(record.currentPeriodEnd).getTime();
      if (!Number.isNaN(end) && end < now) return false;
    }

    return true;
  });

  return { claimed: !!match, record: match || null };
}

export default {
  getAllSubscriptions,
  getSubscription,
  saveSubscription,
  isUserPro,
  grantGiftPro,
  hasClaimedGift,
};

