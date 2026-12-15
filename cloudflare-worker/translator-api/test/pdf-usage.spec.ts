import { env, createExecutionContext } from 'cloudflare:test';
import { describe, it, expect, beforeAll } from 'vitest';
import worker from '../src';
import { PDF_LIMITS, TEXT_FILE_LIMITS, USAGE_LIMITS } from '../src/usage-config';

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

async function insertPdfEvent(userKey: string, ts: number, pages: number, fileHash: string | null = null, pageIndex: number | null = null): Promise<number> {
	const r = await env.DB.prepare(
		"INSERT INTO usage_events (user_key, ts, chars, pages, kind, file_hash, page_index) VALUES (?, ?, 0, ?, 'pdf', ?, ?)"
	).bind(userKey, ts, pages, fileHash, pageIndex).run();
	return r.meta.last_row_id as number;
}

describe('PDF usage quota endpoints', () => {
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
		await env.DB.prepare(
			'CREATE INDEX IF NOT EXISTS idx_usage_kind_ts ON usage_events(user_key, kind, ts)'
		).run();
		await env.DB.prepare(
			'CREATE INDEX IF NOT EXISTS idx_usage_idempotency ON usage_events(user_key, kind, file_hash, page_index, ts)'
		).run();
	});

	describe('validation', () => {
		it('requires userKey when pages is provided', async () => {
			const res = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { pages: 3 } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(res.status).toBe(400);
			expect(await res.json()).toEqual({ error: 'userKey is required' });
		});

		it('rejects invalid pages values with invalid_pages', async () => {
			for (const badPages of [-1, 1.5, 0.5, 501, 'abc', null]) {
				const res = await worker.fetch(
					usageRequest('/api/usage/consume', { body: { userKey: 'u:bad-pdf', pages: badPages } }),
					authedEnv(),
					createExecutionContext()
				);
				expect(res.status).toBe(400);
				expect(await res.json()).toEqual({ error: 'invalid_pages' });
			}
		});

		it('treats pages: 0 as non-PDF translate and requires chars', async () => {
			const res = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey: 'u:zero-pages', pages: 0 } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(res.status).toBe(400);
			expect(await res.json()).toEqual({ error: 'userKey and numeric chars are required' });
		});
	});

	describe('verified tier (10 pages per day)', () => {
		it('allows cumulative 10 pages per day across requests, and rejects subsequent requests', async () => {
			const userKey = `u:verified-pdf-10p-${Date.now()}`;
			const t0 = Date.now();

			// 1st request: 6 pages
			const firstRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', pages: 6 } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(firstRes.status).toBe(200);
			const firstData = await firstRes.json<any>();
			expect(firstData.allowed).toBe(true);
			expect(firstData.limit).toBe(10);
			expect(firstData.used).toBe(6);
			expect(firstData.remaining).toBe(4);
			expect(firstData.code).toBe('page_budget');
			expect(firstData.pdfPagesUsed).toBe(6);
			expect(firstData.pdfPagesLimit).toBe(10);
			expect(typeof firstData.eventId).toBe('number');
			expect(Number.isFinite(Date.parse(firstData.resetAt))).toBe(true);

			// 2nd request: 4 pages (reaches exact 10 pages ceiling)
			const secondRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', pages: 4 } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(secondRes.status).toBe(200);
			const secondData = await secondRes.json<any>();
			expect(secondData.allowed).toBe(true);
			expect(secondData.limit).toBe(10);
			expect(secondData.used).toBe(10);
			expect(secondData.remaining).toBe(0);
			expect(secondData.pdfPagesUsed).toBe(10);
			expect(secondData.pdfPagesLimit).toBe(10);

			// Status check reflects 10 pages used and 0 remaining
			const status = await readStatus(userKey, 'verified');
			expect(status.pdfPagesUsed).toBe(10);
			expect(status.pdfPagesLimit).toBe(10);
			expect(status.pdfPagesRemaining).toBe(0);

			// 3rd request: 1 page -> rejected with PDF_PAGE_LIMIT and structured page_budget info
			const thirdRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', pages: 1 } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(thirdRes.status).toBe(200);
			const thirdData = await thirdRes.json<any>();
			expect(thirdData.allowed).toBe(false);
			expect(thirdData.code).toBe('page_budget');
			expect(thirdData.reason).toBe('PDF_PAGE_LIMIT');
			expect(thirdData.limit).toBe(10);
			expect(thirdData.used).toBe(10);
			expect(thirdData.remaining).toBe(0);
			expect(thirdData.requested).toBe(1);
			expect(thirdData.allowedPages).toBe(0);
			const resetTime = Date.parse(thirdData.resetAt);
			expect(resetTime).toBeGreaterThanOrEqual(t0 + DAY_MS - 5000);
			expect(resetTime).toBeLessThanOrEqual(t0 + DAY_MS + 5000);
		});
	});

	describe('cross-file accumulation (shared budget across files)', () => {
		it('accumulates pages across different files and respects the 10-page daily budget', async () => {
			const userKey = `u:cross-file-${Date.now()}`;

			// File A: 4 pages
			const resA = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', pages: 4, fileHash: 'hash_file_a' },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const dataA = await resA.json<any>();
			expect(dataA.allowed).toBe(true);
			expect(dataA.pdfPagesUsed).toBe(4);
			expect(dataA.remaining).toBe(6);

			// File B: 5 pages
			const resB = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', pages: 5, fileHash: 'hash_file_b' },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const dataB = await resB.json<any>();
			expect(dataB.allowed).toBe(true);
			expect(dataB.pdfPagesUsed).toBe(9);
			expect(dataB.remaining).toBe(1);

			// File C: 1 page (exact 10)
			const resC = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', pages: 1, fileHash: 'hash_file_c' },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const dataC = await resC.json<any>();
			expect(dataC.allowed).toBe(true);
			expect(dataC.pdfPagesUsed).toBe(10);
			expect(dataC.remaining).toBe(0);

			// File D: 1 page -> rejected because cross-file 10 pages limit is reached
			const resD = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', pages: 1, fileHash: 'hash_file_d' },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const dataD = await resD.json<any>();
			expect(dataD.allowed).toBe(false);
			expect(dataD.reason).toBe('PDF_PAGE_LIMIT');
			expect(dataD.remaining).toBe(0);
		});
	});

	describe('partial availability when exceeding (returns only remaining part)', () => {
		it('returns remaining available pages when request exceeds remaining budget without rejecting entirely', async () => {
			const userKey = `u:partial-budget-${Date.now()}`;

			// User already used 4 pages
			const firstRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', pages: 4 } }),
				authedEnv(),
				createExecutionContext()
			);
			expect((await firstRes.json<any>()).remaining).toBe(6);

			// User sends a 12-page document request (pages: 12)
			// Remaining is 6 -> returns allowed: 6 and code: 'page_budget'
			const partialRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', pages: 12 } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(partialRes.status).toBe(200);
			const partialData = await partialRes.json<any>();
			expect(partialData.code).toBe('page_budget');
			expect(partialData.allowed).toBe(6);
			expect(partialData.allowedPages).toBe(6);
			expect(partialData.requested).toBe(12);
			expect(partialData.remaining).toBe(0);
			expect(partialData.used).toBe(10);
			expect(partialData.partial).toBe(true);

			// Subsequent request is completely rejected because all 10 pages are used
			const nextRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', pages: 1 } }),
				authedEnv(),
				createExecutionContext()
			);
			const nextData = await nextRes.json<any>();
			expect(nextData.allowed).toBe(false);
			expect(nextData.remaining).toBe(0);
			expect(nextData.code).toBe('page_budget');
		});
	});

	describe('idempotent retry with (fileHash, pageIndex) (same page retry does not deduct again)', () => {
		it('does not deduct quota when retrying the same (fileHash, pageIndex)', async () => {
			const userKey = `u:idempotency-${Date.now()}`;
			const fileHash = 'sha256_sample_doc_xyz';

			// First translation of page 0
			const resPage0 = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', pages: 1, fileHash, pageIndex: 0 },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const data0 = await resPage0.json<any>();
			expect(data0.allowed).toBe(true);
			expect(data0.pdfPagesUsed).toBe(1);
			expect(data0.remaining).toBe(9);

			// Retry page 0 (same fileHash, same pageIndex) -> must NOT deduct again
			const retryPage0 = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', pages: 1, fileHash, pageIndex: 0 },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const retryData0 = await retryPage0.json<any>();
			expect(retryData0.allowed).toBe(true);
			expect(retryData0.idempotent).toBe(true);
			expect(retryData0.deducted).toBe(false);
			expect(retryData0.pdfPagesUsed).toBe(1);
			expect(retryData0.remaining).toBe(9);

			// Translate page 1 -> successfully deducts page 2
			const resPage1 = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', pages: 1, fileHash, pageIndex: 1 },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const data1 = await resPage1.json<any>();
			expect(data1.allowed).toBe(true);
			expect(data1.pdfPagesUsed).toBe(2);
			expect(data1.remaining).toBe(8);

			// Without fileHash or pageIndex, degrades gracefully to standard non-idempotent accounting
			const fallbackRes = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', pages: 1 },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const fallbackData = await fallbackRes.json<any>();
			expect(fallbackData.allowed).toBe(true);
			expect(fallbackData.pdfPagesUsed).toBe(3);
			expect(fallbackData.remaining).toBe(7);
		});

		it('supports batch idempotency with batchStart as pageIndex: retry batch does not deduct, new batchStart deducts', async () => {
			const userKey = `u:batch-start-${Date.now()}`;
			const fileHash = 'sha256_doc_batch_123';

			// Batch 1: pages 1..3 (batchStart: 1, pages: 3)
			const res1 = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', pages: 3, fileHash, pageIndex: 1 },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const data1 = await res1.json<any>();
			expect(data1.allowed).toBe(true);
			expect(data1.pdfPagesUsed).toBe(3);
			expect(data1.remaining).toBe(7);

			// Retry Batch 1: identical (fileHash, batchStart: 1, pages: 3)
			const res1Retry = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', pages: 3, fileHash, pageIndex: 1 },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const data1Retry = await res1Retry.json<any>();
			expect(data1Retry.allowed).toBe(true);
			expect(data1Retry.idempotent).toBe(true);
			expect(data1Retry.deducted).toBe(false);
			expect(data1Retry.pdfPagesUsed).toBe(3);
			expect(data1Retry.remaining).toBe(7);

			// Batch 2: pages 4..6 (batchStart: 4, pages: 3) -> different batchStart deducts normally
			const res2 = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', pages: 3, fileHash, pageIndex: 4 },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const data2 = await res2.json<any>();
			expect(data2.allowed).toBe(true);
			expect(data2.pdfPagesUsed).toBe(6);
			expect(data2.remaining).toBe(4);
		});
	});

	describe('TXT / Markdown document counting (counted by file)', () => {
		it('allows 10 files per day for verified tier and rejects 11th file', async () => {
			const userKey = `u:txt-files-${Date.now()}`;

			// Consume 10 files
			for (let i = 1; i <= 10; i++) {
				const res = await worker.fetch(
					usageRequest('/api/usage/consume', {
						body: { userKey, tier: 'verified', kind: 'text_file', files: 1, fileHash: `doc_${i}` },
					}),
					authedEnv(),
					createExecutionContext()
				);
				expect(res.status).toBe(200);
				const data = await res.json<any>();
				expect(data.allowed).toBe(true);
				expect(data.textFilesUsed).toBe(i);
				expect(data.textFilesLimit).toBe(10);
				expect(data.remaining).toBe(10 - i);
			}

			// Status check reflects 10 files used
			const status = await readStatus(userKey, 'verified');
			expect(status.textFilesUsed).toBe(10);
			expect(status.textFilesLimit).toBe(10);
			expect(status.textFilesRemaining).toBe(0);

			// 11th file is rejected
			const rejectRes = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', kind: 'text_file', files: 1, fileHash: 'doc_11' },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const rejectData = await rejectRes.json<any>();
			expect(rejectData.allowed).toBe(false);
			expect(rejectData.reason).toBe('FILE_DAILY_LIMIT');
			expect(rejectData.remaining).toBe(0);

			// Retrying an already recorded text file is idempotent and does not reject
			const retryDoc1 = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'verified', kind: 'text_file', files: 1, fileHash: 'doc_1' },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const retryDoc1Data = await retryDoc1.json<any>();
			expect(retryDoc1Data.allowed).toBe(true);
			expect(retryDoc1Data.idempotent).toBe(true);
		});

		it('pro tier is unmetered for text files (limit is null)', async () => {
			const userKey = `u:txt-pro-${Date.now()}`;
			const res = await worker.fetch(
				usageRequest('/api/usage/consume', {
					body: { userKey, tier: 'pro', kind: 'text_file', files: 1 },
				}),
				authedEnv(),
				createExecutionContext()
			);
			const data = await res.json<any>();
			expect(data.allowed).toBe(true);
			expect(data.textFilesLimit).toBeNull();
		});
	});

	describe('pro tier (pagesPerDay: 50)', () => {
		it('allows cumulative 50 pages, and rejects another 1 page with PDF_PAGE_LIMIT', async () => {
			const userKey = `u:pro-pdf-${Date.now()}`;
			const t0 = Date.now();

			// 1st request: 30 pages
			const firstRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'pro', pages: 30 } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(firstRes.status).toBe(200);
			const firstData = await firstRes.json<any>();
			expect(firstData.allowed).toBe(true);
			expect(firstData.limit).toBe(50);
			expect(firstData.used).toBe(30);
			expect(firstData.remaining).toBe(20);
			expect(firstData.pdfPagesUsed).toBe(30);
			expect(firstData.pdfPagesLimit).toBe(50);

			// 2nd request: 20 pages (reaching exactly 50)
			const secondRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'pro', pages: 20 } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(secondRes.status).toBe(200);
			const secondData = await secondRes.json<any>();
			expect(secondData.allowed).toBe(true);
			expect(secondData.limit).toBe(50);
			expect(secondData.used).toBe(50);
			expect(secondData.remaining).toBe(0);
			expect(secondData.pdfPagesUsed).toBe(50);
			expect(secondData.pdfPagesLimit).toBe(50);

			// Status check
			const status = await readStatus(userKey, 'pro');
			expect(status.pdfPagesUsed).toBe(50);
			expect(status.pdfPagesLimit).toBe(50);
			expect(status.monthlyUsed).toBe(0);

			// 3rd request: 1 more page (total 51 > 50) -> rejected with PDF_PAGE_LIMIT
			const thirdRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'pro', pages: 1 } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(thirdRes.status).toBe(200);
			const thirdData = await thirdRes.json<any>();
			expect(thirdData.allowed).toBe(false);
			expect(thirdData.reason).toBe('PDF_PAGE_LIMIT');
			expect(thirdData.limit).toBe(50);
			expect(thirdData.used).toBe(50);
			expect(thirdData.remaining).toBe(0);
			expect(thirdData.window).toBe('day');
			expect(thirdData.pdfPagesUsed).toBe(50);
			expect(thirdData.pdfPagesLimit).toBe(50);
			const resetTime = Date.parse(thirdData.resetAt);
			expect(resetTime).toBeGreaterThanOrEqual(t0 + DAY_MS - 5000);
			expect(resetTime).toBeLessThanOrEqual(t0 + DAY_MS + 5000);
		});
	});

	describe('PDF priority principle & monthly chars independence', () => {
		it('does not increase monthlyUsed when translating PDF', async () => {
			const userKey = `u:monthly-pdf-${Date.now()}`;

			// Regular translation with 500 chars
			await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'pro', chars: 500 } }),
				authedEnv(),
				createExecutionContext()
			);

			const statusBefore = await readStatus(userKey, 'pro');
			expect(statusBefore.monthlyUsed).toBe(500);

			// Translate 10 PDF pages
			const pdfRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'pro', pages: 10 } }),
				authedEnv(),
				createExecutionContext()
			);
			const pdfData = await pdfRes.json<any>();
			expect(pdfData.allowed).toBe(true);

			// monthlyUsed in status must remain 500
			const statusAfter = await readStatus(userKey, 'pro');
			expect(statusAfter.monthlyUsed).toBe(500);
			expect(statusAfter.pdfPagesUsed).toBe(10);
		});

		it('allows PDF translation even when monthly character quota is completely exhausted', async () => {
			const userKey = `u:exhausted-char-pdf-${Date.now()}`;
			const now = Date.now();

			// Insert translation event that exhausts monthlyChars
			await env.DB.prepare(
				"INSERT INTO usage_events (user_key, ts, chars, pages, kind) VALUES (?, ?, ?, 0, 'translate')"
			).bind(userKey, now, USAGE_LIMITS.pro.monthlyChars).run();

			// Normal translation is rejected due to MONTHLY_CHAR_LIMIT
			const normalRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'pro', chars: 10 } }),
				authedEnv(),
				createExecutionContext()
			);
			const normalData = await normalRes.json<any>();
			expect(normalData.allowed).toBe(false);
			expect(normalData.reason).toBe('MONTHLY_CHAR_LIMIT');

			// PDF translation is still allowed (skips monthly character check)
			const pdfRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'pro', pages: 5 } }),
				authedEnv(),
				createExecutionContext()
			);
			const pdfData = await pdfRes.json<any>();
			expect(pdfData.allowed).toBe(true);
			expect(pdfData.pdfPagesUsed).toBe(5);
		});
	});

	describe('release & rolling 24h window', () => {
		it('releases PDF quota via /api/usage/release', async () => {
			const userKey = `u:release-pdf-${Date.now()}`;

			const consumeRes = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', pages: 3 } }),
				authedEnv(),
				createExecutionContext()
			);
			const consumed = await consumeRes.json<any>();
			expect(consumed.allowed).toBe(true);
			expect(consumed.pdfPagesUsed).toBe(3);

			// Release the event
			const releaseRes = await worker.fetch(
				usageRequest('/api/usage/release', { body: { eventId: consumed.eventId } }),
				authedEnv(),
				createExecutionContext()
			);
			expect(releaseRes.status).toBe(200);
			expect(await releaseRes.json()).toEqual({ success: true });

			// Status reflects 0 PDF pages
			const status = await readStatus(userKey, 'verified');
			expect(status.pdfPagesUsed).toBe(0);
		});

		it('ignores PDF events older than 24 hours', async () => {
			const userKey = `u:window-pdf-${Date.now()}`;
			const now = Date.now();

			// Insert 2 old PDF events (25 hours ago) totaling 10 pages
			await insertPdfEvent(userKey, now - 25 * 60 * 60 * 1000, 5);
			await insertPdfEvent(userKey, now - 26 * 60 * 60 * 1000, 5);

			// Verified user should still be able to run 10 PDF pages
			const res = await worker.fetch(
				usageRequest('/api/usage/consume', { body: { userKey, tier: 'verified', pages: 3 } }),
				authedEnv(),
				createExecutionContext()
			);
			const data = await res.json<any>();
			expect(data.allowed).toBe(true);
			expect(data.used).toBe(3);
			expect(data.pdfPagesUsed).toBe(3);
			expect(data.remaining).toBe(7);
		});
	});
});
