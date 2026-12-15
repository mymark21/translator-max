import { env, createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { describe, it, expect, beforeAll, vi } from 'vitest';
import worker from '../src';
import { USAGE_LIMITS } from '../src/usage-config';

const SECRET = 'internal_test_secret';
const DAY_MS = 24 * 60 * 60 * 1000;

function authedEnv(overrides: Record<string, unknown> = {}): any {
	return { ...env, INTERNAL_API_SECRET: SECRET, ...overrides };
}

function usageRequest(path: string, opts: {
	method?: string;
	body?: unknown;
	secret?: string | null;
	query?: Record<string, string>;
} = {}): Request {
	const url = new URL(`http://example.com${path}`);
	for (const [k, v] of Object.entries(opts.query ?? {})) url.searchParams.set(k, v);
	const headers: Record<string, string> = { 'Content-Type': 'application/json' };
	const secret = opts.secret === undefined ? SECRET : opts.secret;
	if (secret !== null) headers['x-internal-secret'] = secret;
	return new Request(url.toString(), {
		method: opts.method ?? 'POST',
		headers,
		body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
	});
}

async function readStatus(userKey: string, tier = 'verified'): Promise<any> {
	const res = await worker.fetch(
		usageRequest('/api/usage/status', { method: 'GET', query: { userKey, tier } }),
		authedEnv(),
		createExecutionContext()
	);
	expect(res.status).toBe(200);
	return res.json();
}

async function insertEvent(userKey: string, ts: number, chars: number): Promise<number> {
	const r = await env.DB.prepare(
		"INSERT INTO usage_events (user_key, ts, chars, kind) VALUES (?, ?, ?, 'translate')"
	).bind(userKey, ts, chars).run();
	return r.meta.last_row_id as number;
}

/** Bulk insert, so a 24-hour window can be filled without 3k round trips. */
async function insertEvents(userKey: string, tsList: number[], chars = 10): Promise<void> {
	const batchSize = 20;
	for (let i = 0; i < tsList.length; i += batchSize) {
		const chunk = tsList.slice(i, i + batchSize);
		const placeholders = chunk.map(() => "(?, ?, ?, 'translate')").join(', ');
		const binds: unknown[] = [];
		for (const ts of chunk) binds.push(userKey, ts, chars);
		await env.DB.prepare(
			`INSERT INTO usage_events (user_key, ts, chars, kind) VALUES ${placeholders}`
		).bind(...binds).run();
	}
}

describe('usage quota endpoints', () => {
	beforeAll(async () => {
		await env.DB.prepare(`
			CREATE TABLE IF NOT EXISTS usage_events (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				user_key TEXT NOT NULL,
				ts INTEGER NOT NULL,
				chars INTEGER NOT NULL,
				pages INTEGER NOT NULL DEFAULT 0,
				kind TEXT NOT NULL DEFAULT 'translate',
				file_hash TEXT,
				page_index INTEGER
			)
		`).run();
		try {
			await env.DB.prepare('ALTER TABLE usage_events ADD COLUMN file_hash TEXT').run();
		} catch {}
		try {
			await env.DB.prepare('ALTER TABLE usage_events ADD COLUMN page_index INTEGER').run();
		} catch {}
		await env.DB.prepare(
			'CREATE INDEX IF NOT EXISTS idx_usage_user_ts ON usage_events(user_key, ts)'
		).run();
	});

	describe('auth', () => {
		it('rejects consume without x-internal-secret with 401', async () => {
			const req = usageRequest('/api/usage/consume', { body: { userKey: 'u:noauth', chars: 10 }, secret: null });
			const res = await worker.fetch(req, authedEnv(), createExecutionContext());
			expect(res.status).toBe(401);
			expect(await res.json()).toEqual({ success: false, error: 'Unauthorized' });
		});

		it('rejects status and release with a wrong secret', async () => {
			const statusRes = await worker.fetch(
				usageRequest('/api/usage/status', { method: 'GET', query: { userKey: 'u:noauth' }, secret: 'wrong' }),
				authedEnv(),
				createExecutionContext()
			);
			expect(statusRes.status).toBe(401);

			const releaseRes = await worker.fetch(
				usageRequest('/api/usage/release', { body: { eventId: 1 }, secret: 'wrong' }),
				authedEnv(),
				createExecutionContext()
			);
			expect(releaseRes.status).toBe(401);
		});

		it('returns 503 when INTERNAL_API_SECRET is not configured', async () => {
			const withoutSecret = { ...env };
			delete withoutSecret.INTERNAL_API_SECRET;
			const res = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey: 'u:noauth', chars: 10 } }),
				withoutSecret as any,
				createExecutionContext()
			);
			expect(res.status).toBe(503);
			expect(await res.json()).toEqual({ success: false, error: 'Server not configured' });
		});
	});

	describe('POST /api/usage/consume + GET /api/usage/status', () => {
		it('records usage and status reports the same numbers', async () => {
			const userKey = 'u:consume-basic';
			const consumeRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', chars: 120 } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(consumeRes.status).toBe(200);
			const consumed = await consumeRes.json() as any;
			expect(consumed.allowed).toBe(true);
			expect(consumed.used).toBe(1);
			expect(consumed.remaining).toBe(USAGE_LIMITS.verified.perHour - 1);
			expect(consumed.monthlyUsed).toBe(120);
			expect(typeof consumed.eventId).toBe('number');

			const status = await readStatus(userKey);
			expect(status.allowed).toBe(true);
			expect(status.used).toBe(consumed.used);
			expect(status.remaining).toBe(consumed.remaining);
			expect(status.monthlyUsed).toBe(120);
			expect(status.monthlyLimit).toBe(USAGE_LIMITS.verified.monthlyChars);
			expect(status.limit).toBe(USAGE_LIMITS.verified.perHour);
		});

		it('rejects with HOURLY_LIMIT once the rolling hour is full', async () => {
			const userKey = 'u:consume-hourly';
			const now = Date.now();
			for (let i = 0; i < USAGE_LIMITS.verified.perHour; i += 1) {
				await insertEvent(userKey, now - i * 1000, 10);
			}

			const res = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', chars: 10 } }),
				authedEnv(),
				createExecutionContext()
			);
			// Quota rejections are a normal 200 answer with allowed:false
			expect(res.status).toBe(200);
			const data = await res.json() as any;
			expect(data.allowed).toBe(false);
			expect(data.reason).toBe('HOURLY_LIMIT');
			expect(data.used).toBe(USAGE_LIMITS.verified.perHour);
			expect(data.remaining).toBe(0);
			expect(Number.isFinite(Date.parse(data.resetAt))).toBe(true);

			const status = await readStatus(userKey);
			expect(status.allowed).toBe(false);
			expect(status.used).toBe(USAGE_LIMITS.verified.perHour);
			expect(status.remaining).toBe(0);
		});

		it('rejects with MONTHLY_CHAR_LIMIT once the UTC-month limit is reached', async () => {
			const userKey = 'u:consume-monthly';
			await insertEvent(userKey, Date.now(), USAGE_LIMITS.pro.monthlyChars);

			const res = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'pro', chars: 5 } }),
				authedEnv(),
				createExecutionContext()
			);
			const data = await res.json() as any;
			expect(data.allowed).toBe(false);
			expect(data.reason).toBe('MONTHLY_CHAR_LIMIT');
			expect(data.monthlyUsed).toBe(USAGE_LIMITS.pro.monthlyChars);
			expect(data.monthlyLimit).toBe(USAGE_LIMITS.pro.monthlyChars);
			expect(Number.isFinite(Date.parse(data.resetAt))).toBe(true);

			const status = await readStatus(userKey, 'pro');
			expect(status.allowed).toBe(false);
			expect(status.monthlyUsed).toBe(USAGE_LIMITS.pro.monthlyChars);
		});

		it('requires userKey and a non-negative numeric chars', async () => {
			for (const body of [{ chars: 10 }, { userKey: 'u:bad' }, { userKey: 'u:bad', chars: -1 }, { userKey: 'u:bad', chars: 'x' }]) {
				const res = await worker.fetch(
					usageRequest('/api/usage/consume', { body }),
					authedEnv(),
					createExecutionContext()
				);
				expect(res.status).toBe(400);
			}

			const statusRes = await worker.fetch(
				usageRequest('/api/usage/status', { method: 'GET' }),
				authedEnv(),
				createExecutionContext()
			);
			expect(statusRes.status).toBe(400);
		});
	});

	describe('POST /api/usage/release', () => {
		it('rolls the quota back after releasing the recorded event', async () => {
			const userKey = 'u:release';
			const consumeRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', chars: 300 } }),
				authedEnv(),
				createExecutionContext()
			);
			const consumed = await consumeRes.json() as any;
			expect(await readStatus(userKey)).toMatchObject({ used: 1, monthlyUsed: 300 });

			const releaseRes = await worker.fetch(
				usageRequest('/api/usage/release', { body: { eventId: consumed.eventId } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(releaseRes.status).toBe(200);
			expect(await releaseRes.json()).toEqual({ success: true });

			const status = await readStatus(userKey);
			expect(status.used).toBe(0);
			expect(status.monthlyUsed).toBe(0);
			expect(status.remaining).toBe(USAGE_LIMITS.verified.perHour);
			expect(status.allowed).toBe(true);
		});

		it('rejects an invalid eventId with 400', async () => {
			for (const body of [{}, { eventId: 'abc' }, { eventId: 0 }, { eventId: -3 }, { eventId: 1.5 }]) {
				const res = await worker.fetch(
					usageRequest('/api/usage/release', { body }),
					authedEnv(),
					createExecutionContext()
				);
				expect(res.status).toBe(400);
			}
		});
	});

	describe('scheduled handler', () => {
		it('0 4 * * * prunes usage_events older than 40 days and keeps recent rows', async () => {
			const oldKey = 'u:cron-old';
			const freshKey = 'u:cron-fresh';
			const now = Date.now();
			await insertEvent(oldKey, now - 41 * DAY_MS, 10);
			await insertEvent(freshKey, now - 1 * DAY_MS, 10);

			const ctx = createExecutionContext();
			await worker.scheduled!({ cron: '0 4 * * *', scheduledTime: now, noRetry() {} } as any, authedEnv(), ctx);
			await waitOnExecutionContext(ctx);

			const oldRow = await env.DB.prepare('SELECT COUNT(*) AS n FROM usage_events WHERE user_key = ?')
				.bind(oldKey).first<{ n: number }>();
			const freshRow = await env.DB.prepare('SELECT COUNT(*) AS n FROM usage_events WHERE user_key = ?')
				.bind(freshKey).first<{ n: number }>();
			expect(Number(oldRow?.n)).toBe(0);
			expect(Number(freshRow?.n)).toBe(1);
		});

		it('0 5 * * * does not throw when CREEM_API_KEY is missing', async () => {
			const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
			const withoutKey = authedEnv();
			delete withoutKey.CREEM_API_KEY;
			const ctx = createExecutionContext();

			await expect(
				worker.scheduled!({ cron: '0 5 * * *', scheduledTime: Date.now(), noRetry() {} } as any, withoutKey, ctx)
			).resolves.toBeUndefined();
			await waitOnExecutionContext(ctx);
			expect(errSpy).toHaveBeenCalledWith('[reconcile] CREEM_API_KEY missing');
			errSpy.mockRestore();
		});
	});
});

describe('share bonus credits', () => {
	// Isolated storage per describe block: re-create both tables here.
	beforeAll(async () => {
		await env.DB.prepare(`
			CREATE TABLE IF NOT EXISTS usage_events (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				user_key TEXT NOT NULL,
				ts INTEGER NOT NULL,
				chars INTEGER NOT NULL,
				pages INTEGER NOT NULL DEFAULT 0,
				kind TEXT NOT NULL DEFAULT 'translate'
			)
		`).run();
		await env.DB.prepare(
			'CREATE INDEX IF NOT EXISTS idx_usage_user_ts ON usage_events(user_key, ts)'
		).run();
		await env.DB.prepare(`
			CREATE TABLE IF NOT EXISTS quota_bonus (
				user_key TEXT NOT NULL,
				hour_bucket INTEGER NOT NULL,
				credits INTEGER NOT NULL DEFAULT 0,
				PRIMARY KEY (user_key, hour_bucket)
			)
		`).run();
	});

	it('grants credits once and caps repeat shares within the same hour', async () => {
		const userKey = `u:share-${Date.now()}`;

		const first = await worker.fetch(
			usageRequest('/api/usage/bonus', { body: { userKey } }),
			authedEnv(),
			createExecutionContext()
		);
		expect(first.status).toBe(200);
		const firstBody = await first.json<any>();
		expect(firstBody.bonus).toBe(10);
		expect(firstBody.granted).toBe(10);

		const second = await worker.fetch(
			usageRequest('/api/usage/bonus', { body: { userKey } }),
			authedEnv(),
			createExecutionContext()
		);
		const secondBody = await second.json<any>();
		expect(secondBody.bonus).toBe(10);
	});

	it('reports the bonus in status and raises the hourly limit by it', async () => {
		const userKey = `u:share-status-${Date.now()}`;
		const before = await readStatus(userKey);
		expect(before.bonus).toBe(0);
		expect(before.limit).toBe(USAGE_LIMITS.verified.perHour);

		await worker.fetch(
			usageRequest('/api/usage/bonus', { body: { userKey } }),
			authedEnv(),
			createExecutionContext()
		);

		const after = await readStatus(userKey);
		expect(after.bonus).toBe(10);
		expect(after.limit).toBe(USAGE_LIMITS.verified.perHour + 10);
	});

	it('lets a member translate past the base hourly limit after sharing', async () => {
		const userKey = `u:share-consume-${Date.now()}`;
		const now = Date.now();
		for (let i = 0; i < USAGE_LIMITS.verified.perHour; i++) {
			await insertEvent(userKey, now, 1);
		}

		const blocked = await worker.fetch(
			usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', chars: 5 } }),
			authedEnv(),
			createExecutionContext()
		);
		const blockedBody = await blocked.json<any>();
		expect(blockedBody.allowed).toBe(false);
		expect(blockedBody.reason).toBe('HOURLY_LIMIT');

		await worker.fetch(
			usageRequest('/api/usage/bonus', { body: { userKey } }),
			authedEnv(),
			createExecutionContext()
		);

		const allowed = await worker.fetch(
			usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', chars: 5 } }),
			authedEnv(),
			createExecutionContext()
		);
		const allowedBody = await allowed.json<any>();
		expect(allowedBody.allowed).toBe(true);
		expect(allowedBody.bonus).toBe(10);
		expect(allowedBody.limit).toBe(USAGE_LIMITS.verified.perHour + 10);
	});

	describe('pro rate window', () => {
		it('does not stop a pro member at the verified hourly cap', async () => {
			const userKey = `u:pro-hourly-${Date.now()}`;
			const now = Date.now();
			await insertEvents(userKey, Array.from({ length: USAGE_LIMITS.verified.perHour + 5 }, (_, i) => now - i * 1000));

			const res = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'pro', chars: 10 } }),
				authedEnv(),
				createExecutionContext()
			);
			const data = await res.json<any>();
			expect(data.allowed).toBe(true);
			expect(data.window).toBe('day');
			expect(data.limit).toBe(USAGE_LIMITS.pro.perDay);

			const status = await readStatus(userKey, 'pro');
			expect(status.allowed).toBe(true);
			expect(status.limit).toBe(USAGE_LIMITS.pro.perDay);
			expect(status.window).toBe('day');
		});

		it('rejects with DAILY_LIMIT once the rolling day is full', async () => {
			const userKey = `u:pro-daily-${Date.now()}`;
			const now = Date.now();
			await insertEvents(userKey, Array.from({ length: USAGE_LIMITS.pro.perDay }, (_, i) => now - (i % 3600) * 1000));

			const res = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'pro', chars: 10 } }),
				authedEnv(),
				createExecutionContext()
			);
			const data = await res.json<any>();
			expect(data.allowed).toBe(false);
			expect(data.reason).toBe('DAILY_LIMIT');
			expect(data.used).toBe(USAGE_LIMITS.pro.perDay);
			expect(data.remaining).toBe(0);
			expect(Number.isFinite(Date.parse(data.resetAt))).toBe(true);
		});

		it('ignores events older than 24 hours', async () => {
			const userKey = `u:pro-window-${Date.now()}`;
			const now = Date.now();
			await insertEvents(userKey, Array.from({ length: USAGE_LIMITS.pro.perDay }, () => now - DAY_MS - 60_000));

			const res = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'pro', chars: 10 } }),
				authedEnv(),
				createExecutionContext()
			);
			const data = await res.json<any>();
			expect(data.allowed).toBe(true);
			expect(data.used).toBe(1);
		});

		it('does not raise the pro limit with share credits', async () => {
			const userKey = `u:pro-bonus-${Date.now()}`;

			await worker.fetch(
				usageRequest('/api/usage/bonus', { body: { userKey } }),
				authedEnv(),
				createExecutionContext()
			);

			const status = await readStatus(userKey, 'pro');
			expect(status.bonus).toBe(10);
			expect(status.limit).toBe(USAGE_LIMITS.pro.perDay);
		});
	});
});
