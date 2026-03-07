/**
 * Translator Max API - Cloudflare Worker
 * Handles user submissions (comments and feature requests)
 */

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
				if (fromUrl) {
					stmt = env.DB.prepare(
						'SELECT email, content, from_url, created_at FROM comments WHERE status = 1 AND from_url = ? ORDER BY created_at DESC LIMIT 50'
					).bind(fromUrl);
				} else {
					stmt = env.DB.prepare(
						'SELECT email, content, from_url, created_at FROM comments WHERE status = 1 ORDER BY created_at DESC LIMIT 50'
					);
				}
				const { results } = await stmt.all();

				return new Response(
					JSON.stringify({ success: true, data: results }),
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

			// Health check
			if (url.pathname === '/health') {
				return new Response(
					JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }),
					{ status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
				);
			}

			return new Response('Not Found', { status: 404, headers: corsHeaders });

		} catch (error) {
			console.error('Error:', error);
			return new Response(
				JSON.stringify({ error: 'Internal server error', details: error.message }),
				{ status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
			);
		}
	},
} satisfies ExportedHandler<Env>;
