/**
 * Translator Max API - Cloudflare Worker
 * Handles user submissions (comments and feature requests)
 */

import { reconcileSubscriptions } from './creemReconcile';
import { mapCreemEvent, verifyCreemSignature } from './creemWebhook';
import {
	USAGE_LIMITS,
	PDF_LIMITS,
	TEXT_FILE_LIMITS,
	TEXT_FILES_PER_DAY,
	resolveTier,
	rateWindow,
	HOUR_MS,
	DAY_MS,
	startOfMonthUTC,
	nextMonthStartUTC,
} from './usage-config';

// Worker env = generated Env plus secrets configured via `wrangler secret put`.
type WorkerEnv = Env & { INTERNAL_API_SECRET?: string; TURNSTILE_SECRET?: string };

// Fallback secret for local/dev runs where TURNSTILE_SECRET is not configured.
// Production should set the secret via `wrangler secret put TURNSTILE_SECRET`.
const TURNSTILE_SECRET_FALLBACK = '0x4AAAAAACnm_y9558pnyl9BhpqAJnSQGSY';

export function getTurnstileSecret(env: WorkerEnv): string {
	return env.TURNSTILE_SECRET || TURNSTILE_SECRET_FALLBACK;
}

interface CommentRequest {
	email: string;
	reply_content: string;
	from_url?: string;
	turnstile_token: string;
}

interface FeatureRequest {
	name: string;
	email: string;
	featureRequest: string;
	useCase?: string;
	turnstile_token: string;
}

interface TranslationLog {
	translator_id: string;
	input_text: string;
	output_text?: string;
	email?: string;
}

// CORS headers
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type',
};

export type TurnstileResult =
	| { ok: true }
	| { ok: false; codes: string[] };

export interface TurnstileFailureInfo {
	status: number;
	code: string;
	message: string;
}

export function turnstileFailure(
	result: { ok?: boolean; codes?: string[] } | TurnstileResult
): TurnstileFailureInfo {
	const codes = 'codes' in result && Array.isArray(result.codes) ? result.codes : [];
	if (codes.includes('timeout-or-duplicate')) {
		return {
			status: 409,
			code: 'TURNSTILE_DUPLICATE',
			message: 'That verification already expired or was already used. Please verify again.',
		};
	}
	if (codes.includes('invalid-input-secret')) {
		return {
			status: 500,
			code: 'TURNSTILE_MISCONFIGURED',
			message: 'Verification is temporarily unavailable. Please try again later.',
		};
	}
	return {
		status: 403,
		code: 'TURNSTILE_FAILED',
		message: 'Verification failed. Please try again.',
	};
}

// Verify Turnstile token
export async function verifyTurnstile(token: string, ip: string, env: WorkerEnv): Promise<TurnstileResult> {
	try {
		const formData = new FormData();
		formData.append('secret', getTurnstileSecret(env));
		formData.append('response', token);
		formData.append('remoteip', ip);

		const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
			method: 'POST',
			body: formData,
		});

		const outcome = (await result.json()) as { success: boolean; 'error-codes'?: string[] };
		if (outcome?.success) {
			return { ok: true };
		}
		const rawCodes = outcome?.['error-codes'];
		const codes = Array.isArray(rawCodes) ? rawCodes : ['unknown-error'];
		return { ok: false, codes };
	} catch {
		return { ok: false, codes: ['network-error'] };
	}
}

// JSON response helper
function json(data: unknown, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: { ...corsHeaders, 'Content-Type': 'application/json' },
	});
}

// Internal secret authentication helper
function requireInternalSecret(request: Request, env: WorkerEnv): Response | null {
	const expected = (env as any).INTERNAL_API_SECRET as string | undefined;
	if (!expected) return json({ success: false, error: 'Server not configured' }, 503);
	if (request.headers.get('x-internal-secret') !== expected) return json({ success: false, error: 'Unauthorized' }, 401);
	return null;
}

/**
 * Share bonus: sharing the tool earns extra translations on top of the tier
 * allowance. Credits live in their own table and expire with the UTC hour
 * bucket they were granted in, so they can never stack into a permanent
 * allowance. A missing table or a transient D1 error fails open (0 credits)
 * rather than blocking a translation.
 */
export const SHARE_BONUS_PER_SHARE = 10;
export const SHARE_BONUS_HOURLY_CAP = 10;

export function hourBucket(now: number): number {
	return Math.floor(now / HOUR_MS);
}

async function readBonusCredits(db: Env['DB'], userKey: string, now: number): Promise<number> {
	try {
		const row = await db
			.prepare('SELECT credits FROM quota_bonus WHERE user_key = ? AND hour_bucket = ?')
			.bind(userKey, hourBucket(now))
			.first<{ credits: number }>();
		return Number(row?.credits ?? 0);
	} catch {
		return 0;
	}
}

export interface SubscriptionUpsertInput {
	userId?: string;
	email: string;
	subscriptionId?: string;
	customerId?: string;
	productId?: string;
	status?: string;
	currentPeriodEnd?: string | null;
}

export async function upsertSubscription(
	env: Env,
	record: SubscriptionUpsertInput
): Promise<Record<string, unknown>> {
	const normalizedEmail = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
	if (!normalizedEmail) {
		throw new Error('email is required for subscription upsert');
	}

	const normalizedStatus = record.status || 'active';
	const now = new Date().toISOString();

	await env.DB.prepare(`
		INSERT INTO subscriptions (user_id, email, subscription_id, customer_id, product_id, status, current_period_end, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(email) DO UPDATE SET
			user_id = COALESCE(excluded.user_id, subscriptions.user_id),
			subscription_id = COALESCE(excluded.subscription_id, subscriptions.subscription_id),
			customer_id = COALESCE(excluded.customer_id, subscriptions.customer_id),
			product_id = COALESCE(excluded.product_id, subscriptions.product_id),
			status = excluded.status,
			current_period_end = COALESCE(excluded.current_period_end, subscriptions.current_period_end),
			updated_at = excluded.updated_at
	`).bind(
		record.userId || null,
		normalizedEmail,
		record.subscriptionId || null,
		record.customerId || null,
		record.productId || null,
		normalizedStatus,
		record.currentPeriodEnd || null,
		now,
		now
	).run();

	const row = await env.DB.prepare(
		'SELECT user_id, email, subscription_id, customer_id, product_id, status, current_period_end, created_at, updated_at FROM subscriptions WHERE email = ? LIMIT 1'
	).bind(normalizedEmail).first();

	return row ? {
		userId: row.user_id,
		email: row.email,
		subscriptionId: row.subscription_id,
		customerId: row.customer_id,
		productId: row.product_id,
		status: row.status,
		currentPeriodEnd: row.current_period_end,
		createdAt: row.created_at,
		updatedAt: row.updated_at,
	} : {};
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		// Handle CORS preflight
		if (request.method === 'OPTIONS') {
			return new Response(null, { headers: corsHeaders });
		}

		const url = new URL(request.url);
		const clientIP = request.headers.get('CF-Connecting-IP') || 'unknown';

		try {
			// POST /api/usage/consume - Check and record usage
			if (url.pathname === '/api/usage/consume' && request.method === 'POST') {
				const authError = requireInternalSecret(request, env);
				if (authError) return authError;

				const body = (await request.json().catch(() => ({}))) as {
					userKey?: string;
					tier?: string;
					chars?: number;
					pages?: number;
					fileHash?: string;
					pageIndex?: number;
					kind?: string;
					files?: number;
				};

				// PDF 分支：若 pages 是有限数字且 > 0 走 PDF 分支
				if (body.pages !== undefined && body.pages !== 0) {
					if (!body.userKey) {
						return json({ error: 'userKey is required' }, 400);
					}
					if (typeof body.pages !== 'number' || !Number.isInteger(body.pages) || body.pages < 1 || body.pages > 500) {
						return json({ error: 'invalid_pages' }, 400);
					}

					const userKey = body.userKey;
					const pages = body.pages;
					const tier = resolveTier(body.tier);
					const limit = PDF_LIMITS[tier].pagesPerDay ?? (tier === 'pro' ? 50 : 10);
					const now = Date.now();
					const windowStart = now - DAY_MS;

					// 幂等检查：若提供了 fileHash 与 pageIndex，且 24 小时内已成功记账，则不重复扣额度
					if (body.fileHash && typeof body.pageIndex === 'number') {
						const existingRow = await env.DB.prepare(
							'SELECT id FROM usage_events WHERE user_key = ? AND kind = \'pdf\' AND file_hash = ? AND page_index = ? AND ts > ? LIMIT 1'
						).bind(userKey, body.fileHash, body.pageIndex, windowStart).first<{ id: number }>();

						if (existingRow) {
							const pdfWindowRow = await env.DB.prepare(
								'SELECT COALESCE(SUM(pages), 0) AS total, COUNT(*) AS count, MIN(ts) AS min_ts FROM usage_events WHERE user_key = ? AND kind = \'pdf\' AND ts > ?'
							).bind(userKey, windowStart).first<{ total: number; count: number; min_ts: number | null }>();

							const total = Number(pdfWindowRow?.total ?? 0);
							const count = Number(pdfWindowRow?.count ?? 0);
							const minTs = pdfWindowRow?.min_ts !== null && pdfWindowRow?.min_ts !== undefined ? Number(pdfWindowRow.min_ts) : null;
							const resetTs = (minTs !== null ? minTs : now) + DAY_MS;
							const resetAt = new Date(resetTs).toISOString();

							return json({
								allowed: true,
								idempotent: true,
								deducted: false,
								code: 'page_budget',
								limit,
								used: total,
								remaining: Math.max(0, limit - total),
								requested: pages,
								allowedPages: pages,
								resetAt,
								window: 'day',
								eventId: existingRow.id,
								pdfJobsUsed: count,
								pdfJobsLimit: PDF_LIMITS[tier].jobsPerDay,
								pdfPagesUsed: total,
								pdfPagesLimit: limit,
							});
						}
					}

					const pdfWindowRow = await env.DB.prepare(
						'SELECT COALESCE(SUM(pages), 0) AS total, COUNT(*) AS count, MIN(ts) AS min_ts FROM usage_events WHERE user_key = ? AND kind = \'pdf\' AND ts > ?'
					).bind(userKey, windowStart).first<{ total: number; count: number; min_ts: number | null }>();

					const total = Number(pdfWindowRow?.total ?? 0);
					const count = Number(pdfWindowRow?.count ?? 0);
					const minTs = pdfWindowRow?.min_ts !== null && pdfWindowRow?.min_ts !== undefined ? Number(pdfWindowRow.min_ts) : null;
					const resetTs = (minTs !== null ? minTs : now) + DAY_MS;
					const resetAt = new Date(resetTs).toISOString();
					const remaining = Math.max(0, limit - total);
					const requested = pages;

					// 额度已完全耗尽
					if (remaining <= 0) {
						return json({
							allowed: false,
							code: 'page_budget',
							reason: 'PDF_PAGE_LIMIT',
							limit,
							used: total,
							remaining: 0,
							requested,
							allowedPages: 0,
							resetAt,
							window: 'day',
							pdfJobsUsed: count,
							pdfJobsLimit: PDF_LIMITS[tier].jobsPerDay,
							pdfPagesUsed: total,
							pdfPagesLimit: limit,
						});
					}

					// 预算超出但部分可用：只翻剩余页数，其余不整体拒绝
					if (requested > remaining) {
						const pagesToConsume = remaining;
						const insertResult = await env.DB.prepare(
							'INSERT INTO usage_events (user_key, ts, chars, pages, kind, file_hash, page_index) VALUES (?, ?, 0, ?, \'pdf\', ?, ?)'
						).bind(userKey, now, pagesToConsume, body.fileHash || null, typeof body.pageIndex === 'number' ? body.pageIndex : null).run();

						const eventId = insertResult.meta.last_row_id;
						const newTotal = total + pagesToConsume;

						return json({
							allowed: pagesToConsume,
							partial: true,
							code: 'page_budget',
							limit,
							used: newTotal,
							remaining: 0,
							requested,
							allowedPages: pagesToConsume,
							resetAt,
							window: 'day',
							eventId,
							pdfJobsUsed: count + 1,
							pdfJobsLimit: PDF_LIMITS[tier].jobsPerDay,
							pdfPagesUsed: newTotal,
							pdfPagesLimit: limit,
						});
					}

					// 全量放行：requested <= remaining
					const pagesToConsume = requested;
					const insertResult = await env.DB.prepare(
						'INSERT INTO usage_events (user_key, ts, chars, pages, kind, file_hash, page_index) VALUES (?, ?, 0, ?, \'pdf\', ?, ?)'
					).bind(userKey, now, pagesToConsume, body.fileHash || null, typeof body.pageIndex === 'number' ? body.pageIndex : null).run();

					const eventId = insertResult.meta.last_row_id;
					const newTotal = total + pagesToConsume;

					return json({
						allowed: true,
						code: 'page_budget',
						limit,
						used: newTotal,
						remaining: limit - newTotal,
						requested,
						allowedPages: pagesToConsume,
						resetAt,
						window: 'day',
						eventId,
						pdfJobsUsed: count + 1,
						pdfJobsLimit: PDF_LIMITS[tier].jobsPerDay,
						pdfPagesUsed: newTotal,
						pdfPagesLimit: limit,
					});
				}

				// TXT/Markdown 文件分支：按文件计数
				if (body.files !== undefined || body.kind === 'text_file' || body.kind === 'file') {
					if (!body.userKey) {
						return json({ error: 'userKey is required' }, 400);
					}

					const userKey = body.userKey;
					const files = typeof body.files === 'number' && Number.isInteger(body.files) && body.files > 0 ? body.files : 1;
					const tier = resolveTier(body.tier);
					const limit = TEXT_FILE_LIMITS[tier].filesPerDay;
					const now = Date.now();
					const windowStart = now - DAY_MS;

					// 幂等检查：若提供了 fileHash 且 24 小时内已记账，则不重复计入
					if (body.fileHash) {
						const existingRow = await env.DB.prepare(
							'SELECT id FROM usage_events WHERE user_key = ? AND (kind = \'text_file\' OR kind = \'file\') AND file_hash = ? AND ts > ? LIMIT 1'
						).bind(userKey, body.fileHash, windowStart).first<{ id: number }>();

						if (existingRow) {
							const fileRow = await env.DB.prepare(
								'SELECT COUNT(*) AS count, MIN(ts) AS min_ts FROM usage_events WHERE user_key = ? AND (kind = \'text_file\' OR kind = \'file\') AND ts > ?'
							).bind(userKey, windowStart).first<{ count: number; min_ts: number | null }>();

							const used = Number(fileRow?.count ?? 0);
							const minTs = fileRow?.min_ts !== null && fileRow?.min_ts !== undefined ? Number(fileRow.min_ts) : null;
							const resetTs = (minTs !== null ? minTs : now) + DAY_MS;
							const resetAt = new Date(resetTs).toISOString();

							return json({
								allowed: true,
								idempotent: true,
								deducted: false,
								code: 'file_budget',
								limit: limit ?? 0,
								used,
								remaining: limit !== null ? Math.max(0, limit - used) : null,
								resetAt,
								window: 'day',
								eventId: existingRow.id,
								textFilesUsed: used,
								textFilesLimit: limit,
							});
						}
					}

					const fileRow = await env.DB.prepare(
						'SELECT COUNT(*) AS count, MIN(ts) AS min_ts FROM usage_events WHERE user_key = ? AND (kind = \'text_file\' OR kind = \'file\') AND ts > ?'
					).bind(userKey, windowStart).first<{ count: number; min_ts: number | null }>();

					const used = Number(fileRow?.count ?? 0);
					const minTs = fileRow?.min_ts !== null && fileRow?.min_ts !== undefined ? Number(fileRow.min_ts) : null;
					const resetTs = (minTs !== null ? minTs : now) + DAY_MS;
					const resetAt = new Date(resetTs).toISOString();

					if (limit !== null && used + files > limit) {
						return json({
							allowed: false,
							code: 'file_budget',
							reason: 'FILE_DAILY_LIMIT',
							limit,
							used,
							remaining: Math.max(0, limit - used),
							resetAt,
							window: 'day',
							textFilesUsed: used,
							textFilesLimit: limit,
						});
					}

					const insertResult = await env.DB.prepare(
						'INSERT INTO usage_events (user_key, ts, chars, pages, kind, file_hash) VALUES (?, ?, ?, 0, \'text_file\', ?)'
					).bind(userKey, now, body.chars ?? 0, body.fileHash || null).run();

					const eventId = insertResult.meta.last_row_id;
					const newUsed = used + files;

					return json({
						allowed: true,
						code: 'file_budget',
						limit: limit ?? 0,
						used: newUsed,
						remaining: limit !== null ? Math.max(0, limit - newUsed) : null,
						resetAt,
						window: 'day',
						eventId,
						textFilesUsed: newUsed,
						textFilesLimit: limit,
					});
				}


				if (!body.userKey || typeof body.chars !== 'number' || !Number.isFinite(body.chars) || body.chars < 0) {
					return json({ error: 'userKey and numeric chars are required' }, 400);
				}

				const userKey = body.userKey;
				const chars = Math.floor(body.chars);
				const tier = resolveTier(body.tier);
				const limit = USAGE_LIMITS[tier];
				const monthlyLimit = limit.monthlyChars;
				const rate = rateWindow(tier);

				const now = Date.now();
				const bonus = await readBonusCredits(env.DB, userKey, now);
				// Share credits extend the hourly allowance only; a tier metered
				// over a day (Pro) never needs them.
				const countedLimit = rate.limit + (rate.kind === 'hour' ? bonus : 0);
				const monthStart = startOfMonthUTC(now);
				const windowStart = now - rate.windowMs;

				// 1. 月度字符数统计 (UTC月)
				const monthRow = await env.DB.prepare(
					'SELECT COALESCE(SUM(chars), 0) AS total FROM usage_events WHERE user_key = ? AND ts >= ?'
				).bind(userKey, monthStart).first<{ total: number }>();
				const monthlyUsed = Number(monthRow?.total ?? 0);

				// 2. 滚动窗口内请求次数与最早事件时间（小时或 24 小时，按档位）
				const windowRow = await env.DB.prepare(
					'SELECT COUNT(*) AS count, MIN(ts) AS min_ts FROM usage_events WHERE user_key = ? AND ts > ?'
				).bind(userKey, windowStart).first<{ count: number; min_ts: number | null }>();
				const windowCount = Number(windowRow?.count ?? 0);
				const minTs = windowRow?.min_ts !== null && windowRow?.min_ts !== undefined ? Number(windowRow.min_ts) : null;

				// 3. 检查月度字符限额
				if (monthlyUsed >= monthlyLimit) {
					return json({
						allowed: false,
						reason: 'MONTHLY_CHAR_LIMIT',
						limit: countedLimit,
						used: windowCount,
						remaining: 0,
						resetAt: new Date(nextMonthStartUTC(now)).toISOString(),
						monthlyUsed,
						monthlyLimit,
						window: rate.kind,
					});
				}

				// 4. 检查窗口内次数限额
				if (windowCount >= countedLimit) {
					// 精确释放时刻：第 (windowCount - countedLimit + 1) 早的事件的 ts + 窗口长度
					// 0-indexed OFFSET = windowCount - countedLimit
					let releaseTs: number | null = null;
					const offset = Math.max(0, windowCount - countedLimit);
					const targetRow = await env.DB.prepare(
						'SELECT ts FROM usage_events WHERE user_key = ? AND ts > ? ORDER BY ts ASC LIMIT 1 OFFSET ?'
					).bind(userKey, windowStart, offset).first<{ ts: number | string }>();

					if (targetRow && targetRow.ts != null) {
						releaseTs = Number(targetRow.ts) + rate.windowMs;
					} else if (minTs !== null) {
						// 近似回退：查不到偏移行时退回 MIN(ts) + 窗口长度
						releaseTs = minTs + rate.windowMs;
					} else {
						// 仍查不到退回 now + 窗口长度
						releaseTs = now + rate.windowMs;
					}

					return json({
						allowed: false,
						reason: rate.reason,
						limit: countedLimit,
						used: windowCount,
						remaining: 0,
						resetAt: new Date(releaseTs).toISOString(),
						monthlyUsed,
						monthlyLimit,
						bonus,
						window: rate.kind,
					});
				}

				// 5. 写入额度记录
				const insertResult = await env.DB.prepare(
					'INSERT INTO usage_events (user_key, ts, chars, pages, kind) VALUES (?, ?, ?, 0, \'translate\')'
				).bind(userKey, now, chars).run();

				const eventId = insertResult.meta.last_row_id;
				// 成功放行时的 resetAt：当前窗口中最早事件的释放时间（用于展示何时恢复额度）
				const resetTs = (minTs !== null ? minTs : now) + rate.windowMs;
				const resetAt = new Date(resetTs).toISOString();

				return json({
					allowed: true,
					limit: countedLimit,
					used: windowCount + 1,
					remaining: countedLimit - (windowCount + 1),
					resetAt,
					monthlyUsed: monthlyUsed + chars,
					monthlyLimit,
					bonus,
					window: rate.kind,
					eventId,
				});
			}

			// GET /api/usage/status - Query quota status (read-only)
			if (url.pathname === '/api/usage/status' && request.method === 'GET') {
				const authError = requireInternalSecret(request, env);
				if (authError) return authError;

				const userKey = url.searchParams.get('userKey');
				if (!userKey) {
					return json({ error: 'userKey is required' }, 400);
				}

				const tierParam = url.searchParams.get('tier');
				const tier = resolveTier(tierParam);
				const limit = USAGE_LIMITS[tier];
				const monthlyLimit = limit.monthlyChars;
				const rate = rateWindow(tier);

				const now = Date.now();
				const bonus = await readBonusCredits(env.DB, userKey, now);
				const countedLimit = rate.limit + (rate.kind === 'hour' ? bonus : 0);
				const monthStart = startOfMonthUTC(now);
				const windowStart = now - rate.windowMs;

				// 1. 月度字符数统计 (UTC月)
				const monthRow = await env.DB.prepare(
					'SELECT COALESCE(SUM(chars), 0) AS total FROM usage_events WHERE user_key = ? AND ts >= ?'
				).bind(userKey, monthStart).first<{ total: number }>();
				const monthlyUsed = Number(monthRow?.total ?? 0);

				// 2. 滚动窗口内请求次数与最早事件时间（小时或 24 小时，按档位）
				const windowRow = await env.DB.prepare(
					'SELECT COUNT(*) AS count, MIN(ts) AS min_ts FROM usage_events WHERE user_key = ? AND ts > ?'
				).bind(userKey, windowStart).first<{ count: number; min_ts: number | null }>();
				const windowCount = Number(windowRow?.count ?? 0);
				const minTs = windowRow?.min_ts !== null && windowRow?.min_ts !== undefined ? Number(windowRow.min_ts) : null;

				const used = windowCount;
				const remaining = Math.max(0, countedLimit - used);
				const isAllowed = monthlyUsed < monthlyLimit && used < countedLimit;

				let resetAt: string | null;
				if (monthlyUsed >= monthlyLimit) {
					resetAt = new Date(nextMonthStartUTC(now)).toISOString();
				} else if (used >= countedLimit) {
					let releaseTs: number | null = null;
					const offset = Math.max(0, windowCount - countedLimit);
					const targetRow = await env.DB.prepare(
						'SELECT ts FROM usage_events WHERE user_key = ? AND ts > ? ORDER BY ts ASC LIMIT 1 OFFSET ?'
					).bind(userKey, windowStart, offset).first<{ ts: number | string }>();

					if (targetRow && targetRow.ts != null) {
						releaseTs = Number(targetRow.ts) + rate.windowMs;
					} else if (minTs !== null) {
						releaseTs = minTs + rate.windowMs;
					} else {
						releaseTs = now + rate.windowMs;
					}
					resetAt = new Date(releaseTs).toISOString();
				} else if (used === 0) {
					resetAt = null;
				} else {
					const resetTs = (minTs !== null ? minTs : now) + rate.windowMs;
					resetAt = new Date(resetTs).toISOString();
				}

				// 3. 滚动 24 小时 PDF 任务与页数统计 (kind='pdf')
				const dayStart = now - DAY_MS;
				const pdfRow = await env.DB.prepare(
					'SELECT COALESCE(SUM(pages), 0) AS total, COUNT(*) AS count FROM usage_events WHERE user_key = ? AND kind = \'pdf\' AND ts > ?'
				).bind(userKey, dayStart).first<{ total: number; count: number }>();
				const pdfJobsUsed = Number(pdfRow?.count ?? 0);
				const pdfPagesUsed = Number(pdfRow?.total ?? 0);
				const pdfJobsLimit = PDF_LIMITS[tier].jobsPerDay;
				const pdfPagesLimit = PDF_LIMITS[tier].pagesPerDay;
				const pdfPagesRemaining = pdfPagesLimit !== null ? Math.max(0, pdfPagesLimit - pdfPagesUsed) : null;

				// 4. 滚动 24 小时 TXT/Markdown 文件任务统计 (kind in ('text_file', 'file'))
				const textFileRow = await env.DB.prepare(
					'SELECT COUNT(*) AS count FROM usage_events WHERE user_key = ? AND (kind = \'text_file\' OR kind = \'file\') AND ts > ?'
				).bind(userKey, dayStart).first<{ count: number }>();
				const textFilesUsed = Number(textFileRow?.count ?? 0);
				const textFilesLimit = TEXT_FILE_LIMITS[tier].filesPerDay;
				const textFilesRemaining = textFilesLimit !== null ? Math.max(0, textFilesLimit - textFilesUsed) : null;

				return json({
					allowed: isAllowed,
					limit: countedLimit,
					used,
					remaining,
					resetAt,
					monthlyUsed,
					monthlyLimit,
					bonus,
					window: rate.kind,
					pdfJobsUsed,
					pdfJobsLimit,
					pdfPagesUsed,
					pdfPagesLimit,
					pdfPagesRemaining,
					textFilesUsed,
					textFilesLimit,
					textFilesRemaining,
				});
			}

			// POST /api/usage/bonus - grant share credits for the current hour bucket
			if (url.pathname === '/api/usage/bonus' && request.method === 'POST') {
				const authError = requireInternalSecret(request, env);
				if (authError) return authError;

				const body = (await request.json().catch(() => ({}))) as {
					userKey?: string;
					credits?: number;
				};

				if (!body.userKey || typeof body.userKey !== 'string') {
					return json({ error: 'userKey is required' }, 400);
				}

				const grant = Math.max(
					0,
					Math.min(
						typeof body.credits === 'number' && Number.isFinite(body.credits)
							? Math.floor(body.credits)
							: SHARE_BONUS_PER_SHARE,
						SHARE_BONUS_HOURLY_CAP
					)
				);

				const now = Date.now();
				const bucket = hourBucket(now);

				try {
					await env.DB.prepare(
						`INSERT INTO quota_bonus (user_key, hour_bucket, credits) VALUES (?, ?, ?)
						 ON CONFLICT(user_key, hour_bucket)
						 DO UPDATE SET credits = MIN(quota_bonus.credits + excluded.credits, ?)`
					)
						.bind(body.userKey, bucket, grant, SHARE_BONUS_HOURLY_CAP)
						.run();
				} catch (err) {
					console.warn('[usage/bonus] failed to grant credits:', err);
					return json({ error: 'BONUS_UNAVAILABLE' }, 503);
				}

				const credits = await readBonusCredits(env.DB, body.userKey, now);
				return json({
					bonus: credits,
					granted: grant,
					perShare: SHARE_BONUS_PER_SHARE,
					cap: SHARE_BONUS_HOURLY_CAP,
				});
			}

			// POST /api/usage/release - Release/rollback an event (e.g. on translation failure)
			if (url.pathname === '/api/usage/release' && request.method === 'POST') {
				const authError = requireInternalSecret(request, env);
				if (authError) return authError;

				const body = (await request.json().catch(() => ({}))) as {
					eventId?: number;
				};

				if (typeof body.eventId !== 'number' || !Number.isInteger(body.eventId) || body.eventId <= 0) {
					return json({ error: 'Valid eventId is required' }, 400);
				}

				await env.DB.prepare(
					'DELETE FROM usage_events WHERE id = ?'
				).bind(body.eventId).run();

				return json({ success: true });
			}

			// POST /api/reply - Submit comment
			if (url.pathname === '/api/reply' && request.method === 'POST') {
				const data = await request.json() as CommentRequest;

				// Validate input
				if (!data.email || !data.reply_content || !data.turnstile_token) {
					return new Response(
						JSON.stringify({ error: 'Email, content, and verification token are required' }),
						{ status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
					);
				}

				// Verify Turnstile token
				const turnstileResult = await verifyTurnstile(data.turnstile_token, clientIP, env);
				if (!turnstileResult.ok) {
					const path = url.pathname;
					const codes = turnstileResult.codes;
					const ip = clientIP;
					console.error('[turnstile] rejected', { path, codes, ip });
					const failure = turnstileFailure(turnstileResult);
					return new Response(
						JSON.stringify({ error: failure.message, code: failure.code }),
						{ status: failure.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
					);
				}

				// Insert into database
				await env.DB.prepare(
					'INSERT INTO comments (email, content, from_url) VALUES (?, ?, ?)'
				).bind(data.email, data.reply_content, data.from_url || '').run();

				return new Response(
					JSON.stringify({ success: true, message: 'Comment submitted successfully' }),
					{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

			// POST /api/feature-requests - Submit feature request
			if (url.pathname === '/api/feature-requests' && request.method === 'POST') {
				const data = await request.json() as FeatureRequest;

				// Validate input
				if (!data.name || !data.email || !data.featureRequest || !data.turnstile_token) {
					return new Response(
						JSON.stringify({ error: 'Name, email, feature request, and verification token are required' }),
						{ status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
					);
				}

				// Verify Turnstile token
				const turnstileResult = await verifyTurnstile(data.turnstile_token, clientIP, env);
				if (!turnstileResult.ok) {
					const path = url.pathname;
					const codes = turnstileResult.codes;
					const ip = clientIP;
					console.error('[turnstile] rejected', { path, codes, ip });
					const failure = turnstileFailure(turnstileResult);
					return new Response(
						JSON.stringify({ error: failure.message, code: failure.code }),
						{ status: failure.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
					);
				}

				// Insert into database
				await env.DB.prepare(
					'INSERT INTO feature_requests (name, email, feature_request, use_case) VALUES (?, ?, ?, ?)'
				).bind(data.name, data.email, data.featureRequest, data.useCase || '').run();

				return new Response(
					JSON.stringify({ success: true, message: 'Feature request submitted successfully' }),
					{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

			// GET /api/comments - Get approved comments (public)
			if (url.pathname === '/api/comments' && request.method === 'GET') {
				const fromUrl = url.searchParams.get('url');
				let stmt;

				// Privacy helper: mask email on public response
				function maskUsername(name: string): string {
					if (!name) return 'anonymous';
					if (name.length <= 3) {
						const mid = Math.floor(name.length / 2);
						return name.slice(0, mid) + '***' + name.slice(mid);
					}
					const start = Math.round((name.length - 3) / 2);
					return name.slice(0, start) + '***' + name.slice(start + 3);
				}

				if (fromUrl) {
					// Extract pathname to match across domains (e.g. www vs non-www, localhost vs production)
					let pathname = fromUrl;
					try {
						const parsed = new URL(fromUrl);
						pathname = parsed.pathname;
					} catch {
						pathname = fromUrl.split('?')[0].split('#')[0];
					}

					stmt = env.DB.prepare(
						'SELECT id, email, content, from_url, created_at, status FROM comments WHERE (status = 1 OR status = "1" OR status = "approved") AND (from_url = ? OR from_url LIKE ? OR from_url LIKE ?) ORDER BY created_at DESC LIMIT 50'
					).bind(fromUrl, `%${pathname}`, `%${pathname.replace(/^\/[a-z]{2}(-[a-z]{2})?\//, '/')}%`);
				} else {
					stmt = env.DB.prepare(
						'SELECT id, email, content, from_url, created_at, status FROM comments WHERE (status = 1 OR status = "1" OR status = "approved") ORDER BY created_at DESC LIMIT 50'
					);
				}
				const { results } = await stmt.all();

				const safeResults = (results || []).map((row: any) => {
					const rawEmail = String(row.email || '');
					const at = rawEmail.indexOf('@');
					const localPart = at > 0 ? rawEmail.slice(0, at) : rawEmail;
					const masked = maskUsername(localPart);
					return {
						...row,
						email: masked,
						name: masked,
					};
				});

				return new Response(
					JSON.stringify({ success: true, data: safeResults }),
					{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

			// GET /api/admin/comments - Get all comments (for admin)
			if (url.pathname === '/api/admin/comments' && request.method === 'GET') {
				const { results } = await env.DB.prepare(
					'SELECT * FROM comments ORDER BY created_at DESC LIMIT 100'
				).all();

				return new Response(
					JSON.stringify({ success: true, data: results }),
					{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

			// POST /api/admin/comments/status - Moderate / toggle comment display status
			if (url.pathname === '/api/admin/comments/status' && request.method === 'POST') {
				const data = await request.json() as { id: number; status?: string; is_visible?: boolean };
				if (!data.id) {
					return new Response(
						JSON.stringify({ error: 'Comment id is required' }),
						{ status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
					);
				}

				const targetStatus = data.is_visible !== undefined
					? (data.is_visible ? '1' : 'rejected')
					: (data.status || '1');

				await env.DB.prepare(
					'UPDATE comments SET status = ? WHERE id = ?'
				).bind(targetStatus, data.id).run();

				return new Response(
					JSON.stringify({ success: true, id: data.id, status: targetStatus }),
					{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

			// GET /api/feature-requests - Get all feature requests (for admin)
			if (url.pathname === '/api/feature-requests' && request.method === 'GET') {
				const { results } = await env.DB.prepare(
					'SELECT * FROM feature_requests ORDER BY created_at DESC LIMIT 100'
				).all();

				return new Response(
					JSON.stringify({ success: true, data: results }),
					{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

			// POST /api/translation-logs - Record translation input (fire and forget)
			if (url.pathname === '/api/translation-logs' && request.method === 'POST') {
				const data = await request.json() as TranslationLog;

				if (!data.translator_id || !data.input_text) {
					return new Response(
						JSON.stringify({ error: 'translator_id and input_text are required' }),
						{ status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
					);
				}

				await env.DB.prepare(
					'INSERT INTO translation_logs (translator_id, input_text, output_text, email, ip) VALUES (?, ?, ?, ?, ?)'
				).bind(
					data.translator_id,
					data.input_text,
					data.output_text || null,
					data.email || null,
					clientIP
				).run();

				return new Response(
					JSON.stringify({ success: true }),
					{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

			// GET /api/translation-logs - Get logs (for admin)
			if (url.pathname === '/api/translation-logs' && request.method === 'GET') {
				const { results } = await env.DB.prepare(
					'SELECT * FROM translation_logs ORDER BY created_at DESC LIMIT 100'
				).all();

				return new Response(
					JSON.stringify({ success: true, data: results }),
					{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

		// POST /api/user-translators - Save user-created translator
		if (url.pathname === '/api/user-translators' && request.method === 'POST') {
			const data = await request.json() as { email: string; title: string; description: string; rules: string };

			if (!data.email || !data.title) {
				return new Response(
					JSON.stringify({ error: 'email and title are required' }),
					{ status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

			function generateSlug(): string {
				const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
				let result = '';
				for (let i = 0; i < 8; i++) {
					result += chars.charAt(Math.floor(Math.random() * chars.length));
				}
				return result + '_' + Date.now();
			}

			let slug = generateSlug();
			let inserted = false;
			for (let attempt = 0; attempt < 5; attempt++) {
				try {
					await env.DB.prepare(
						'INSERT INTO user_translators (slug, email, title, description, rules) VALUES (?, ?, ?, ?, ?)'
					).bind(slug, data.email, data.title, data.description || '', data.rules || '').run();
					inserted = true;
					break;
				} catch {
					slug = generateSlug();
				}
			}

			if (!inserted) {
				return new Response(
					JSON.stringify({ error: 'Failed to generate unique slug' }),
					{ status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

			return new Response(
				JSON.stringify({ success: true, slug }),
				{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
			);
		}

		// GET /api/user-translators/by-slug - Get single translator by slug
		if (url.pathname === '/api/user-translators/by-slug' && request.method === 'GET') {
			const slug = url.searchParams.get('slug');
			if (!slug) {
				return new Response(
					JSON.stringify({ error: 'slug is required' }),
					{ status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}
			const result = await env.DB.prepare(
				'SELECT slug, email, title, description, rules, created_at FROM user_translators WHERE slug = ?'
			).bind(slug).first();
			if (!result) {
				return new Response(
					JSON.stringify({ error: 'Not found' }),
					{ status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}
			return new Response(
				JSON.stringify({ success: true, data: result }),
				{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
			);
		}

		// GET /api/user-translators - Get user translators by email
		if (url.pathname === '/api/user-translators' && request.method === 'GET') {
			const email = url.searchParams.get('email');
			if (!email) {
				return new Response(
					JSON.stringify({ error: 'email is required' }),
					{ status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}
			const { results } = await env.DB.prepare(
				'SELECT slug, title, description, created_at FROM user_translators WHERE email = ? ORDER BY created_at DESC'
			).bind(email).all();

			return new Response(
				JSON.stringify({ success: true, data: results }),
				{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
			);
		}

		// POST /api/webhook/creem - Receive Creem webhooks (HMAC-SHA256 signed)
		if (url.pathname === '/api/webhook/creem' && request.method === 'POST') {
			const secret = (env as any).CREEM_WEBHOOK_SECRET as string | undefined;
			if (!secret) {
				return json({ success: false, error: 'Webhook secret not configured' }, 503);
			}

			const rawBody = await request.text();
			const isValid = await verifyCreemSignature(
				rawBody,
				request.headers.get('creem-signature'),
				secret
			);
			if (!isValid) {
				return json({ success: false, error: 'Invalid signature' }, 400);
			}

			try {
				const record = mapCreemEvent(JSON.parse(rawBody));
				if (!record) {
					return json({ success: true, ignored: true });
				}

				await upsertSubscription(env, record);
				return json({ success: true });
			} catch (error: any) {
				console.error('[creem-webhook] processing failed:', error?.message || String(error));
				return json({ success: false, error: 'Webhook processing failed' }, 500);
			}
		}

		// POST /api/subscriptions/save - Upsert subscription in Cloudflare D1
		if (url.pathname === '/api/subscriptions/save' && request.method === 'POST') {
			const authErr = requireInternalSecret(request, env);
			if (authErr) return authErr;

			const body = (await request.json().catch(() => ({}))) as any;
			const { userId, email, subscriptionId, customerId, productId, status, currentPeriodEnd } = body || {};

			if (!email && !userId) {
				return json({ success: false, error: 'email or userId is required' }, 400);
			}

			if (!email) {
				return json({ success: false, error: 'email is required' }, 400);
			}

			const record = await upsertSubscription(env, {
				userId,
				email,
				subscriptionId,
				customerId,
				productId,
				status,
				currentPeriodEnd,
			});

			return json({
				success: true,
				data: Object.keys(record).length > 0 ? record : null,
			});
		}

		// GET /api/subscriptions/get - Query subscription from Cloudflare D1
		if (url.pathname === '/api/subscriptions/get' && request.method === 'GET') {
			const authErr = requireInternalSecret(request, env);
			if (authErr) return authErr;

			const email = url.searchParams.get('email');
			const userId = url.searchParams.get('userId');

			if (!email && !userId) {
				return json({ success: false, error: 'email or userId is required' }, 400);
			}

			const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

			let record: any = null;
			if (normalizedEmail) {
				record = await env.DB.prepare(
					'SELECT user_id, email, subscription_id, customer_id, product_id, status, current_period_end, created_at, updated_at FROM subscriptions WHERE email = ? LIMIT 1'
				).bind(normalizedEmail).first();
			} else if (userId) {
				record = await env.DB.prepare(
					'SELECT user_id, email, subscription_id, customer_id, product_id, status, current_period_end, created_at, updated_at FROM subscriptions WHERE user_id = ? LIMIT 1'
				).bind(userId).first();
			}

			return json({
				success: true,
				data: record ? {
					userId: record.user_id,
					email: record.email,
					subscriptionId: record.subscription_id,
					customerId: record.customer_id,
					productId: record.product_id,
					status: record.status,
					currentPeriodEnd: record.current_period_end,
					createdAt: record.created_at,
					updatedAt: record.updated_at,
				} : null,
			});
		}

			// Health check
			if (url.pathname === '/health') {
				return new Response(
					JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }),
					{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

			return new Response('Not Found', { status: 404, headers: corsHeaders });

		} catch (error: any) {
			console.error('Error:', error);
			return new Response(
				JSON.stringify({ error: 'Internal server error', details: error?.message || String(error) }),
				{ status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
			);
		}
	},

	async scheduled(event, env, ctx) {
		// 每日 04:00 UTC：清理 40 天前过期的额度记录
		if (event.cron === '0 4 * * *') {
			const cutoff = Date.now() - 40 * 24 * 60 * 60 * 1000;
			ctx.waitUntil(
				env.DB.prepare('DELETE FROM usage_events WHERE ts < ?').bind(cutoff).run().catch((err: unknown) => {
					console.error('Scheduled cleanup error for usage_events:', err);
				})
			);
			return;
		}

		// 每日 05:00 UTC：Creem 订阅对账
		if (event.cron === '0 5 * * *') {
			const apiKey = (env as any).CREEM_API_KEY as string | undefined;
			if (!apiKey) {
				console.error('[reconcile] CREEM_API_KEY missing');
				return;
			}
			ctx.waitUntil(
				reconcileSubscriptions({
					apiKey,
					baseUrl: 'https://api.creem.io',
					upsert: (r) => upsertSubscription(env, r),
				})
					.then((s) => console.log('[reconcile]', JSON.stringify(s)))
					.catch((e) => console.error('[reconcile] failed', String(e)))
			);
			return;
		}
	},
} satisfies ExportedHandler<Env>;
