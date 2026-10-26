/**
 * Translator Max API - Cloudflare Worker
 * Handles user submissions (comments and feature requests)
 */

import { reconcileSubscriptions } from './creemReconcile';
import { mapCreemEvent, verifyCreemSignature } from './creemWebhook';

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

// Verify Turnstile token
async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
	const formData = new FormData();
	formData.append('secret', '0x4AAAAAACnm_y9558pnyl9BhpqAJnSQGSY');
	formData.append('response', token);
	formData.append('remoteip', ip);

	const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
		method: 'POST',
		body: formData,
	});

	const outcome = await result.json() as { success: boolean };
	return outcome.success;
}

// JSON response helper
function json(data: unknown, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: { ...corsHeaders, 'Content-Type': 'application/json' },
	});
}

// Internal secret authentication helper
function requireInternalSecret(request: Request, env: Env): Response | null {
	const expected = (env as any).INTERNAL_API_SECRET as string | undefined;
	if (!expected) return json({ success: false, error: 'Server not configured' }, 503);
	if (request.headers.get('x-internal-secret') !== expected) return json({ success: false, error: 'Unauthorized' }, 401);
	return null;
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
				const isValid = await verifyTurnstile(data.turnstile_token, clientIP);
				if (!isValid) {
					return new Response(
						JSON.stringify({ error: 'Verification failed. Please try again.' }),
						{ status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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
				const isValid = await verifyTurnstile(data.turnstile_token, clientIP);
				if (!isValid) {
					return new Response(
						JSON.stringify({ error: 'Verification failed. Please try again.' }),
						{ status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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

	async scheduled(controller, env, ctx) {
		if (controller.cron !== '0 5 * * *') return;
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
	},
} satisfies ExportedHandler<Env>;
