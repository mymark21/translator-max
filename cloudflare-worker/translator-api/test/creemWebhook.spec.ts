import { env, createExecutionContext } from 'cloudflare:test';
import { describe, it, expect, beforeAll } from 'vitest';
import worker from '../src';
import { mapCreemEvent, verifyCreemSignature } from '../src/creemWebhook';

const SECRET = 'whsec_test';

/** Computes the real hex HMAC-SHA256 signature Creem would send for a raw body. */
async function signBody(body: string, secret = SECRET): Promise<string> {
	const key = await crypto.subtle.importKey(
		'raw',
		new TextEncoder().encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
	return Array.from(new Uint8Array(digest))
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}

function webhookRequest(body: string, signature?: string): Request {
	const headers: Record<string, string> = { 'Content-Type': 'application/json' };
	if (signature !== undefined) headers['creem-signature'] = signature;
	return new Request('http://example.com/api/webhook/creem', {
		method: 'POST',
		headers,
		body,
	});
}

describe('creemWebhook module', () => {
	describe('mapCreemEvent', () => {
		it('maps subscription.paid with current_period_end_date to active + ISO period end', () => {
			const res = mapCreemEvent({
				id: 'evt_1',
				eventType: 'subscription.paid',
				created_at: '2026-10-26T00:00:00.000Z',
				object: {
					id: 'sub_1',
					current_period_end_date: '2026-11-01T00:00:00.000Z',
					metadata: { userId: 'usr_1', email: '  User@Example.COM ' },
					customer: { id: 'cust_1', email: 'cust@example.com' },
					product: { id: 'prod_1' },
				},
			});

			expect(res).toEqual({
				userId: 'usr_1',
				email: 'user@example.com',
				subscriptionId: 'sub_1',
				customerId: 'cust_1',
				productId: 'prod_1',
				status: 'active',
				currentPeriodEnd: '2026-11-01T00:00:00.000Z',
			});
		});

		it('maps subscription.active without period end to active with undefined currentPeriodEnd', () => {
			const res = mapCreemEvent({
				eventType: 'subscription.active',
				object: { id: 'sub_2', customer: { email: 'active@example.com' } },
			});

			expect(res?.status).toBe('active');
			expect(res?.currentPeriodEnd).toBeUndefined();
		});

		it('maps checkout.completed to active', () => {
			const res = mapCreemEvent({
				eventType: 'checkout.completed',
				object: { id: 'sub_3', metadata: { email: 'checkout@example.com' } },
			});
			expect(res?.status).toBe('active');
		});

		it('uses the nested subscription id for a real checkout.completed payload', () => {
			const res = mapCreemEvent({
				id: 'evt_ch_1',
				eventType: 'checkout.completed',
				created_at: '2026-10-26T00:00:00.000Z',
				object: {
					id: 'ch_2tS7Gcmqup5eCCmnWqIqmn',
					object: 'checkout',
					customer: {
						id: 'cust_1',
						email: 'adrian.hills@glasgow.ac.uk',
						metadata: { email: 'adrian.hills@glasgow.ac.uk', userId: 'usr_1' },
					},
					product: { id: 'prod_1' },
					subscription: {
						id: 'sub_7cWYDFOZjHy8t2BFqlrBlw',
						object: 'subscription',
						customer: 'cust_1',
						product: 'prod_1',
						status: 'active',
						current_period_end_date: '2026-11-26T00:00:00.000Z',
					},
					metadata: { email: 'adrian.hills@glasgow.ac.uk', userId: 'usr_1' },
				},
			});

			expect(res).toEqual({
				userId: 'usr_1',
				email: 'adrian.hills@glasgow.ac.uk',
				subscriptionId: 'sub_7cWYDFOZjHy8t2BFqlrBlw',
				customerId: 'cust_1',
				productId: 'prod_1',
				status: 'active',
				currentPeriodEnd: '2026-11-26T00:00:00.000Z',
			});
			expect(res?.subscriptionId).not.toBe('ch_2tS7Gcmqup5eCCmnWqIqmn');
		});

		it('reads string customer/product ids from the nested subscription', () => {
			const res = mapCreemEvent({
				eventType: 'checkout.completed',
				object: {
					id: 'ch_str_1',
					subscription: { id: 'sub_str_1', customer: 'cust_str_1', product: 'prod_str_1' },
					metadata: { email: 'str@example.com' },
				},
			});

			expect(res?.subscriptionId).toBe('sub_str_1');
			expect(res?.customerId).toBe('cust_str_1');
			expect(res?.productId).toBe('prod_str_1');
		});

		it('keeps subscription.canceled working when customer/product are string ids', () => {
			const res = mapCreemEvent({
				eventType: 'subscription.canceled',
				object: {
					id: 'sub_cancel_1',
					object: 'subscription',
					customer: 'cust_cancel_1',
					product: 'prod_cancel_1',
					status: 'canceled',
					current_period_end_date: '2026-12-01T00:00:00.000Z',
					metadata: { email: 'Canceled@Example.com', userId: 'usr_cancel_1' },
				},
			});

			expect(res?.email).toBe('canceled@example.com');
			expect(res?.userId).toBe('usr_cancel_1');
			expect(res?.status).toBe('canceled');
			expect(res?.subscriptionId).toBe('sub_cancel_1');
			expect(res?.customerId).toBe('cust_cancel_1');
			expect(res?.productId).toBe('prod_cancel_1');
			expect(res?.currentPeriodEnd).toBe('2026-12-01T00:00:00.000Z');
		});

		it('falls back to resource.id for checkout.completed without a nested subscription', () => {
			const res = mapCreemEvent({
				eventType: 'checkout.completed',
				object: { id: 'sub_legacy_1', metadata: { email: 'legacy@example.com' } },
			});

			expect(res?.status).toBe('active');
			expect(res?.subscriptionId).toBe('sub_legacy_1');
		});

		it('maps subscription.canceled to canceled while keeping the period end', () => {
			const res = mapCreemEvent({
				eventType: 'subscription.canceled',
				object: {
					id: 'sub_4',
					current_period_end_date: '2026-12-01T00:00:00Z',
					metadata: { email: 'canceled@example.com' },
				},
			});

			expect(res?.status).toBe('canceled');
			expect(res?.currentPeriodEnd).toBe(new Date('2026-12-01T00:00:00Z').toISOString());
		});

		it('maps other revocation events to canceled', () => {
			for (const eventType of [
				'subscription.expired',
				'subscription.paused',
				'subscription.unpaid',
				'subscription.past_due',
				'subscription.scheduled_cancel',
			]) {
				const res = mapCreemEvent({
					eventType,
					object: { metadata: { email: 'user@example.com' } },
				});
				expect(res?.status).toBe('canceled');
			}
		});

		it('returns null for irrelevant event types', () => {
			expect(mapCreemEvent({
				eventType: 'customer_credits.consumed',
				object: { metadata: { email: 'user@example.com' } },
			})).toBeNull();
		});

		it('returns null when no email can be resolved', () => {
			expect(mapCreemEvent({
				eventType: 'subscription.active',
				object: { id: 'sub_5', metadata: {}, customer: {} },
			})).toBeNull();
			expect(mapCreemEvent({
				eventType: 'subscription.active',
				object: { metadata: { email: '   ' } },
			})).toBeNull();
			expect(mapCreemEvent({
				eventType: 'subscription.active',
				object: { customer: { email: 42 } },
			})).toBeNull();
		});

		it('falls back to customer.email and ignores invalid period ends', () => {
			const res = mapCreemEvent({
				eventType: 'subscription.paid',
				object: {
					customer: { email: 'Fallback@Example.com' },
					current_period_end_date: 'not-a-date',
				},
			});

			expect(res?.email).toBe('fallback@example.com');
			expect(res?.currentPeriodEnd).toBeUndefined();
		});

		it('returns null for malformed payloads', () => {
			expect(mapCreemEvent(null)).toBeNull();
			expect(mapCreemEvent(undefined)).toBeNull();
			expect(mapCreemEvent('subscription.active')).toBeNull();
			expect(mapCreemEvent([])).toBeNull();
			expect(mapCreemEvent({})).toBeNull();
			expect(mapCreemEvent({ eventType: 'subscription.active' })).toBeNull();
			expect(mapCreemEvent({ eventType: 123, object: { metadata: { email: 'a@b.com' } } })).toBeNull();
			expect(mapCreemEvent({ eventType: 'subscription.active', object: 'nope' })).toBeNull();
		});
	});

	describe('verifyCreemSignature', () => {
		const body = JSON.stringify({ eventType: 'subscription.active', object: { id: 'sub_1' } });

		it('accepts a correct signature', async () => {
			expect(await verifyCreemSignature(body, await signBody(body), SECRET)).toBe(true);
		});

		it('rejects a tampered body', async () => {
			const signature = await signBody(body);
			expect(await verifyCreemSignature(body + ' ', signature, SECRET)).toBe(false);
		});

		it('rejects empty or missing signatures', async () => {
			expect(await verifyCreemSignature(body, null, SECRET)).toBe(false);
			expect(await verifyCreemSignature(body, '', SECRET)).toBe(false);
			expect(await verifyCreemSignature(body, '   ', SECRET)).toBe(false);
		});

		it('is case-insensitive for hex signatures', async () => {
			const signature = await signBody(body);
			expect(await verifyCreemSignature(body, signature.toUpperCase(), SECRET)).toBe(true);
		});

		it('rejects a signature produced with a different secret', async () => {
			expect(await verifyCreemSignature(body, await signBody(body, 'whsec_other'), SECRET)).toBe(false);
		});
	});
});

describe('POST /api/webhook/creem', () => {
	beforeAll(async () => {
		await env.DB.prepare(`
			CREATE TABLE IF NOT EXISTS subscriptions (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				user_id TEXT, email TEXT NOT NULL UNIQUE,
				subscription_id TEXT, customer_id TEXT, product_id TEXT,
				status TEXT DEFAULT 'active', current_period_end TEXT,
				created_at TEXT NOT NULL, updated_at TEXT NOT NULL
			)
		`).run();
	});

	it('persists a validly signed subscription.paid event', async () => {
		const body = JSON.stringify({
			id: 'evt_1',
			eventType: 'subscription.paid',
			created_at: '2026-10-26T00:00:00.000Z',
			object: {
				id: 'sub_route_1',
				current_period_end_date: '2026-11-26T00:00:00.000Z',
				metadata: { userId: 'usr_route_1', email: 'Route@Example.com' },
				customer: { id: 'cust_route_1', email: 'cust_route_1@example.com' },
				product: { id: 'prod_route_1' },
			},
		});
		const req = webhookRequest(body, await signBody(body));

		const res = await worker.fetch(req, { ...env, CREEM_WEBHOOK_SECRET: SECRET } as any, createExecutionContext());

		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ success: true });

		const row = await env.DB.prepare(
			'SELECT email, status, current_period_end FROM subscriptions WHERE email = ?'
		).bind('route@example.com').first() as any;

		expect(row?.status).toBe('active');
		expect(row?.current_period_end).toBe('2026-11-26T00:00:00.000Z');
	});

	it('acknowledges irrelevant events without writing', async () => {
		const body = JSON.stringify({
			id: 'evt_2',
			eventType: 'customer_credits.consumed',
			object: { metadata: { email: 'ignored@example.com' } },
		});
		const req = webhookRequest(body, await signBody(body));

		const res = await worker.fetch(req, { ...env, CREEM_WEBHOOK_SECRET: SECRET } as any, createExecutionContext());

		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ success: true, ignored: true });
	});

	it('rejects a bad signature with 400', async () => {
		const body = JSON.stringify({
			eventType: 'subscription.active',
			object: { metadata: { email: 'bad@example.com' } },
		});
		const req = webhookRequest(body, await signBody(body, 'whsec_wrong'));

		const res = await worker.fetch(req, { ...env, CREEM_WEBHOOK_SECRET: SECRET } as any, createExecutionContext());

		expect(res.status).toBe(400);
		expect(await res.json()).toEqual({ success: false, error: 'Invalid signature' });
	});

	it('rejects a missing signature with 400', async () => {
		const body = JSON.stringify({ eventType: 'subscription.active', object: {} });
		const req = webhookRequest(body);

		const res = await worker.fetch(req, { ...env, CREEM_WEBHOOK_SECRET: SECRET } as any, createExecutionContext());

		expect(res.status).toBe(400);
	});

	it('returns 503 when CREEM_WEBHOOK_SECRET is not configured', async () => {
		const body = JSON.stringify({ eventType: 'subscription.active', object: {} });
		const req = webhookRequest(body, await signBody(body));

		const res = await worker.fetch(req, { ...env } as any, createExecutionContext());

		expect(res.status).toBe(503);
		expect(await res.json()).toEqual({ success: false, error: 'Webhook secret not configured' });
	});
});
