import { env, createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { describe, it, expect, vi } from 'vitest';
import worker, { upsertSubscription } from '../src';
import {
	mapCreemSubscription,
	fetchCreemSubscriptions,
	reconcileSubscriptions,
} from '../src/creemReconcile';

describe('creemReconcile module', () => {
	describe('mapCreemSubscription', () => {
		it('maps active/trialing/paid/past_due to active', () => {
			for (const status of ['active', 'trialing', 'paid', 'past_due', 'ACTIVE', '  PAID  ']) {
				const res = mapCreemSubscription({
					metadata: { email: 'user@example.com' },
					status,
				});
				expect(res?.status).toBe('active');
			}
		});

		it('maps canceled/expired/paused/unpaid to canceled', () => {
			for (const status of ['canceled', 'expired', 'paused', 'unpaid', 'CANCELED', '  EXPIRED ']) {
				const res = mapCreemSubscription({
					metadata: { email: 'user@example.com' },
					status,
				});
				expect(res?.status).toBe('canceled');
			}
		});

		it('maps unknown/empty status to inactive', () => {
			expect(mapCreemSubscription({ metadata: { email: 'user@example.com' }, status: 'unknown' })?.status).toBe('inactive');
			expect(mapCreemSubscription({ metadata: { email: 'user@example.com' }, status: '' })?.status).toBe('inactive');
			expect(mapCreemSubscription({ metadata: { email: 'user@example.com' } })?.status).toBe('inactive');
		});

		it('returns null if email is missing or empty', () => {
			expect(mapCreemSubscription(null)).toBeNull();
			expect(mapCreemSubscription({})).toBeNull();
			expect(mapCreemSubscription({ metadata: {} })).toBeNull();
			expect(mapCreemSubscription({ metadata: { email: '   ' } })).toBeNull();
			expect(mapCreemSubscription({ customer: { email: '' } })).toBeNull();
		});

		it('resolves email from metadata.email or fallback customer.email', () => {
			const fromMeta = mapCreemSubscription({
				metadata: { email: 'Meta@Example.COM' },
				customer: { email: 'cust@example.com' },
			});
			expect(fromMeta?.email).toBe('meta@example.com');

			const fromCust = mapCreemSubscription({
				customer: { email: 'Cust@Example.COM' },
			});
			expect(fromCust?.email).toBe('cust@example.com');
		});

		it('handles Date and string for current_period_end_date', () => {
			const dateObj = new Date('2026-06-01T12:00:00.000Z');
			const resDate = mapCreemSubscription({
				metadata: { email: 'user@example.com' },
				current_period_end_date: dateObj,
			});
			expect(resDate?.currentPeriodEnd).toBe('2026-06-01T12:00:00.000Z');

			const resStr = mapCreemSubscription({
				metadata: { email: 'user@example.com' },
				current_period_end_date: '2026-07-01T00:00:00Z',
			});
			expect(resStr?.currentPeriodEnd).toBe(new Date('2026-07-01T00:00:00Z').toISOString());

			const resInvalid = mapCreemSubscription({
				metadata: { email: 'user@example.com' },
				current_period_end_date: 'not-a-valid-date',
			});
			expect(resInvalid?.currentPeriodEnd).toBeUndefined();
		});

		it('extracts userId only when string, and copies id/customerId/productId', () => {
			const res1 = mapCreemSubscription({
				id: 'sub_123',
				customer: { id: 'cust_456', email: 'user@example.com' },
				product: { id: 'prod_789' },
				metadata: { userId: 'usr_abc' },
			});
			expect(res1?.subscriptionId).toBe('sub_123');
			expect(res1?.customerId).toBe('cust_456');
			expect(res1?.productId).toBe('prod_789');
			expect(res1?.userId).toBe('usr_abc');

			const res2 = mapCreemSubscription({
				customer: { email: 'user@example.com' },
				metadata: { userId: 12345 },
			});
			expect(res2?.userId).toBeUndefined();
		});
	});

	describe('fetchCreemSubscriptions', () => {
		it('merges pages correctly and stops when next_page is null', async () => {
			const calls: string[] = [];
			const mockFetch: typeof fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
				const url = String(input);
				calls.push(url);
				expect(init?.headers).toEqual({ 'x-api-key': 'test-key' });

				if (url.includes('page_number=1')) {
					return new Response(JSON.stringify({
						items: [{ id: 'sub_1' }, { id: 'sub_2' }],
						pagination: { next_page: 2 },
					}), { status: 200, headers: { 'Content-Type': 'application/json' } });
				}
				if (url.includes('page_number=2')) {
					return new Response(JSON.stringify({
						items: [{ id: 'sub_3' }],
						pagination: { next_page: null },
					}), { status: 200, headers: { 'Content-Type': 'application/json' } });
				}
				return new Response('Not Found', { status: 404 });
			}) as any;

			const result = await fetchCreemSubscriptions('test-key', 'https://api.creem.io', mockFetch);
			expect(result.length).toBe(3);
			expect(result.map((i) => i.id)).toEqual(['sub_1', 'sub_2', 'sub_3']);
			expect(calls.length).toBe(2);
			expect(calls[0]).toContain('page_number=1');
			expect(calls[1]).toContain('page_number=2');
		});

		it('stops when items array is empty', async () => {
			const mockFetch: typeof fetch = vi.fn(async () => {
				return new Response(JSON.stringify({
					items: [],
					pagination: { next_page: 2 },
				}), { status: 200, headers: { 'Content-Type': 'application/json' } });
			}) as any;

			const result = await fetchCreemSubscriptions('test-key', 'https://api.creem.io', mockFetch);
			expect(result).toEqual([]);
		});

		it('throws on non-2xx status code without leaking apiKey or response body', async () => {
			const mockFetch: typeof fetch = vi.fn(async () => {
				return new Response(JSON.stringify({ secret_leak: 'do-not-expose-me' }), { status: 403 });
			}) as any;

			await expect(
				fetchCreemSubscriptions('secret-api-key', 'https://api.creem.io', mockFetch)
			).rejects.toThrow('Creem API returned status 403');

			try {
				await fetchCreemSubscriptions('secret-api-key', 'https://api.creem.io', mockFetch);
			} catch (err: any) {
				expect(err.message).toBe('Creem API returned status 403');
				expect(err.message).not.toContain('secret-api-key');
				expect(err.message).not.toContain('do-not-expose-me');
			}
		});
	});

	describe('reconcileSubscriptions', () => {
		it('handles scanned, upserted, skipped (no email), and continues on upsert error', async () => {
			const mockFetch: typeof fetch = vi.fn(async () => {
				return new Response(JSON.stringify({
					items: [
						{ id: 'sub_ok1', metadata: { email: 'ok1@example.com' }, status: 'active' },
						{ id: 'sub_no_email', status: 'active' },
						{ id: 'sub_error', metadata: { email: 'err@example.com' }, status: 'active' },
					],
					pagination: { next_page: null },
				}), { status: 200, headers: { 'Content-Type': 'application/json' } });
			}) as any;

			const upsertedRecords: any[] = [];
			const mockUpsert = vi.fn(async (rec: any) => {
				if (rec.email === 'err@example.com') {
					throw new Error('D1 write simulated failure');
				}
				upsertedRecords.push(rec);
			});

			const summary = await reconcileSubscriptions({
				apiKey: 'key',
				baseUrl: 'https://api.creem.io',
				upsert: mockUpsert,
				fetchImpl: mockFetch,
			});

			expect(summary).toEqual({
				scanned: 3,
				upserted: 1,
				skipped: 1,
				failed: 1,
				pages: 1,
			});
			expect(upsertedRecords.length).toBe(1);
			expect(upsertedRecords[0].email).toBe('ok1@example.com');
		});

		it('correctly tracks scanned=3, upserted=2, skipped=1 when 1 has no email and none fail', async () => {
			const mockFetch: typeof fetch = vi.fn(async () => {
				return new Response(JSON.stringify({
					items: [
						{ id: 'sub_1', metadata: { email: 'a@example.com' }, status: 'active' },
						{ id: 'sub_2', status: 'active' },
						{ id: 'sub_3', customer: { email: 'b@example.com' }, status: 'canceled' },
					],
					pagination: { next_page: null },
				}), { status: 200, headers: { 'Content-Type': 'application/json' } });
			}) as any;

			const mockUpsert = vi.fn(async () => {});

			const summary = await reconcileSubscriptions({
				apiKey: 'key',
				baseUrl: 'https://api.creem.io',
				upsert: mockUpsert,
				fetchImpl: mockFetch,
			});

			expect(summary).toEqual({
				scanned: 3,
				upserted: 2,
				skipped: 1,
				failed: 0,
				pages: 1,
			});
		});
	});
});

describe('Worker Subscription Endpoints Authentication', () => {
	it('POST /api/subscriptions/save returns 401 when x-internal-secret header is missing', async () => {
		const ctx = createExecutionContext();
		const req = new Request('http://example.com/api/subscriptions/save', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: 'test@example.com' }),
		});
		const res = await worker.fetch(req, { ...env, INTERNAL_API_SECRET: 'test-secret' }, ctx);
		await waitOnExecutionContext(ctx);

		expect(res.status).toBe(401);
		const json = await res.json();
		expect(json).toEqual({ success: false, error: 'Unauthorized' });
	});

	it('POST /api/subscriptions/save returns 401 when x-internal-secret header is incorrect', async () => {
		const ctx = createExecutionContext();
		const req = new Request('http://example.com/api/subscriptions/save', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'x-internal-secret': 'wrong-secret',
			},
			body: JSON.stringify({ email: 'test@example.com' }),
		});
		const res = await worker.fetch(req, { ...env, INTERNAL_API_SECRET: 'test-secret' }, ctx);
		await waitOnExecutionContext(ctx);

		expect(res.status).toBe(401);
		const json = await res.json();
		expect(json).toEqual({ success: false, error: 'Unauthorized' });
	});

	it('POST /api/subscriptions/save returns 503 when INTERNAL_API_SECRET is not configured', async () => {
		const ctx = createExecutionContext();
		const req = new Request('http://example.com/api/subscriptions/save', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'x-internal-secret': 'any-secret',
			},
			body: JSON.stringify({ email: 'test@example.com' }),
		});
		const mockEnv = { ...env };
		delete (mockEnv as any).INTERNAL_API_SECRET;

		const res = await worker.fetch(req, mockEnv, ctx);
		await waitOnExecutionContext(ctx);

		expect(res.status).toBe(503);
		const json = await res.json();
		expect(json).toEqual({ success: false, error: 'Server not configured' });
	});

	it('POST /api/subscriptions/save succeeds auth when secret matches (not 401/503)', async () => {
		const ctx = createExecutionContext();
		const req = new Request('http://example.com/api/subscriptions/save', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'x-internal-secret': 'valid-secret',
			},
			body: JSON.stringify({}),
		});
		const res = await worker.fetch(req, { ...env, INTERNAL_API_SECRET: 'valid-secret' }, ctx);
		await waitOnExecutionContext(ctx);

		expect(res.status).not.toBe(401);
		expect(res.status).not.toBe(503);
		// Input validation returns 400 for empty body
		expect(res.status).toBe(400);
	});

	it('GET /api/subscriptions/get returns 401 when x-internal-secret is missing or invalid', async () => {
		const ctx = createExecutionContext();
		const reqMissing = new Request('http://example.com/api/subscriptions/get?email=test@example.com');
		const resMissing = await worker.fetch(reqMissing, { ...env, INTERNAL_API_SECRET: 'valid-secret' }, ctx);
		expect(resMissing.status).toBe(401);

		const reqWrong = new Request('http://example.com/api/subscriptions/get?email=test@example.com', {
			headers: { 'x-internal-secret': 'bad-secret' },
		});
		const resWrong = await worker.fetch(reqWrong, { ...env, INTERNAL_API_SECRET: 'valid-secret' }, ctx);
		expect(resWrong.status).toBe(401);
	});

	it('GET /api/subscriptions/get returns 503 when INTERNAL_API_SECRET is unconfigured', async () => {
		const ctx = createExecutionContext();
		const req = new Request('http://example.com/api/subscriptions/get?email=test@example.com', {
			headers: { 'x-internal-secret': 'valid-secret' },
		});
		const mockEnv = { ...env };
		delete (mockEnv as any).INTERNAL_API_SECRET;

		const res = await worker.fetch(req, mockEnv, ctx);
		expect(res.status).toBe(503);
	});

	it('GET /api/subscriptions/get succeeds auth when secret matches (not 401/503)', async () => {
		const ctx = createExecutionContext();
		const req = new Request('http://example.com/api/subscriptions/get', {
			headers: { 'x-internal-secret': 'valid-secret' },
		});
		const res = await worker.fetch(req, { ...env, INTERNAL_API_SECRET: 'valid-secret' }, ctx);
		await waitOnExecutionContext(ctx);

		expect(res.status).not.toBe(401);
		expect(res.status).not.toBe(503);
		// Missing email or userId param returns 400
		expect(res.status).toBe(400);
	});

	it('public endpoints like /health remain unauthenticated', async () => {
		const ctx = createExecutionContext();
		const req = new Request('http://example.com/health');
		const res = await worker.fetch(req, env, ctx);
		expect(res.status).toBe(200);
	});
});

describe('upsertSubscription and scheduled handler', () => {
	it('upsertSubscription keeps existing current_period_end when incoming is null (COALESCE fallback)', async () => {
		// Ensure subscriptions table exists in test DB
		await env.DB.prepare(`
			CREATE TABLE IF NOT EXISTS subscriptions (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				user_id TEXT,
				email TEXT NOT NULL UNIQUE,
				subscription_id TEXT,
				customer_id TEXT,
				product_id TEXT,
				status TEXT DEFAULT 'active',
				current_period_end TEXT,
				created_at TEXT NOT NULL,
				updated_at TEXT NOT NULL
			)
		`).run();

		// Step 1: Initial insert with currentPeriodEnd
		const first = await upsertSubscription(env, {
			email: 'subscriber@example.com',
			userId: 'usr_1',
			subscriptionId: 'sub_1',
			currentPeriodEnd: '2026-06-01T00:00:00.000Z',
		});
		expect(first.currentPeriodEnd).toBe('2026-06-01T00:00:00.000Z');

		// Step 2: Second upsert without currentPeriodEnd (e.g. Creem active event without period end)
		const second = await upsertSubscription(env, {
			email: 'subscriber@example.com',
			userId: 'usr_1',
			subscriptionId: 'sub_1',
			status: 'active',
			currentPeriodEnd: null,
		});
		// Must preserve the existing 2026-06-01 date rather than wiping it with NULL
		expect(second.currentPeriodEnd).toBe('2026-06-01T00:00:00.000Z');

		// Step 3: Explicit new period end should update it
		const third = await upsertSubscription(env, {
			email: 'subscriber@example.com',
			currentPeriodEnd: '2026-07-01T00:00:00.000Z',
		});
		expect(third.currentPeriodEnd).toBe('2026-07-01T00:00:00.000Z');
	});

	it('worker.scheduled runs only on 0 5 * * * cron', async () => {
		const ctx = createExecutionContext();
		const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

		// Other cron schedule is ignored
		await worker.scheduled!({ cron: '0 0 * * *', scheduledTime: Date.now(), noRetry() {} } as any, env, ctx);
		await waitOnExecutionContext(ctx);
		expect(logSpy).not.toHaveBeenCalled();

		logSpy.mockRestore();
	});

	it('worker.scheduled logs error when CREEM_API_KEY is missing', async () => {
		const ctx = createExecutionContext();
		const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		const mockEnv = { ...env };
		delete (mockEnv as any).CREEM_API_KEY;

		await worker.scheduled!({ cron: '0 5 * * *', scheduledTime: Date.now(), noRetry() {} } as any, mockEnv, ctx);
		await waitOnExecutionContext(ctx);

		expect(errSpy).toHaveBeenCalledWith('[reconcile] CREEM_API_KEY missing');
		errSpy.mockRestore();
	});
});
