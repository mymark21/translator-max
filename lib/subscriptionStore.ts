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
  return !!record && record.status === 'active';
}

export default {
  getAllSubscriptions,
  getSubscription,
  saveSubscription,
  isUserPro,
};
