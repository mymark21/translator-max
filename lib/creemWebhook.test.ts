import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error - importing a .ts file directly in node:test
import { buildGrantRecord, buildRevokeRecord, toIsoString } from './creemWebhook.ts';
import type { GrantAccessContext, RevokeAccessContext } from '@creem_io/nextjs';

test('1. grant: metadata has userId/email, period is ISO string', () => {
  const ctx = {
    reason: 'subscription_active',
    id: 'sub_123',
    status: 'active',
    current_period_end_date: '2026-11-26T17:00:00.000Z',
    metadata: {
      userId: 'user_abc',
      email: 'meta@example.com',
    },
    customer: {
      id: 'cust_123',
      email: 'cust@example.com',
    },
    product: {
      id: 'prod_pro',
    },
  } as unknown as GrantAccessContext;

  const record = buildGrantRecord(ctx);
  assert.deepEqual(record, {
    userId: 'user_abc',
    email: 'meta@example.com',
    subscriptionId: 'sub_123',
    customerId: 'cust_123',
    productId: 'prod_pro',
    currentPeriodEnd: '2026-11-26T17:00:00.000Z',
    status: 'active',
  });
});

test('2. grant: period is Date object -> output ISO string', () => {
  const d = new Date('2026-12-01T00:00:00.000Z');
  const ctx = {
    reason: 'subscription_paid',
    id: 'sub_456',
    status: 'active',
    current_period_end_date: d,
    metadata: {},
    customer: {
      id: 'cust_456',
      email: 'cust@example.com',
    },
    product: {
      id: 'prod_pro',
    },
  } as unknown as GrantAccessContext;

  const record = buildGrantRecord(ctx);
  assert.equal(record.currentPeriodEnd, '2026-12-01T00:00:00.000Z');
  assert.equal(record.status, 'active');
});

test('3. grant: no metadata -> email falls back to customer.email, userId is undefined', () => {
  const ctx = {
    reason: 'subscription_active',
    id: 'sub_789',
    status: 'active',
    customer: {
      id: 'cust_789',
      email: 'customer_only@example.com',
    },
    product: {
      id: 'prod_pro',
    },
  } as unknown as GrantAccessContext;

  const record = buildGrantRecord(ctx);
  assert.equal(record.userId, undefined);
  assert.equal(record.email, 'customer_only@example.com');
  assert.equal(record.subscriptionId, 'sub_789');
  assert.equal(record.status, 'active');
});

test("4. revoke: status === 'canceled' and currentPeriodEnd is preserved", () => {
  const ctx = {
    reason: 'subscription_canceled',
    id: 'sub_999',
    status: 'canceled',
    current_period_end_date: '2026-11-30T23:59:59.000Z',
    customer: {
      id: 'cust_999',
      email: 'canceled@example.com',
    },
    product: {
      id: 'prod_pro',
    },
  } as unknown as RevokeAccessContext;

  const record = buildRevokeRecord(ctx);
  assert.equal(record.status, 'canceled');
  assert.equal(record.currentPeriodEnd, '2026-11-30T23:59:59.000Z');
  assert.equal(record.subscriptionId, 'sub_999');
  assert.equal(record.email, 'canceled@example.com');
});

test('5. grant: period is missing -> currentPeriodEnd is undefined', () => {
  const ctx = {
    reason: 'subscription_active',
    id: 'sub_empty',
    status: 'active',
    customer: {
      id: 'cust_empty',
      email: 'empty@example.com',
    },
    product: {
      id: 'prod_pro',
    },
  } as unknown as GrantAccessContext;

  const record = buildGrantRecord(ctx);
  assert.equal(record.currentPeriodEnd, undefined);
  assert.equal(record.status, 'active');
});

test('6. toIsoString handles various inputs safely', () => {
  assert.equal(toIsoString(undefined), undefined);
  assert.equal(toIsoString(null), undefined);
  assert.equal(toIsoString(''), undefined);
  assert.equal(toIsoString('invalid-date'), undefined);
  assert.equal(toIsoString(new Date('invalid')), undefined);
  assert.equal(toIsoString('2026-10-26T17:00:00Z'), '2026-10-26T17:00:00.000Z');
  assert.equal(toIsoString(new Date('2026-10-26T17:00:00Z')), '2026-10-26T17:00:00.000Z');
});
