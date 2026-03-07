/**
 * Translator Max API - Cloudflare Worker
 * Handles user submissions (comments and feature requests)
 */

interface CommentRequest {
	email: string;
	reply_content: string;
	from_url?: string;
}

interface FeatureRequest {
	name: string;
	email: string;
	featureRequest: string;
	useCase?: string;
}

// CORS headers
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
	async fetch(request, env, ctx): Promise<Response> {
		// Handle CORS preflight
		if (request.method === 'OPTIONS') {
			return new Response(null, { headers: corsHeaders });
		}

		const url = new URL(request.url);

		try {
			// POST /api/reply - Submit comment
			if (url.pathname === '/api/reply' && request.method === 'POST') {
				const data = await request.json() as CommentRequest;

				// Validate input
				if (!data.email || !data.reply_content) {
					return new Response(
						JSON.stringify({ error: 'Email and content are required' }),
						{ status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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
				if (!data.name || !data.email || !data.featureRequest) {
					return new Response(
						JSON.stringify({ error: 'Name, email, and feature request are required' }),
						{ status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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

			// GET /api/comments - Get all comments (for admin)
			if (url.pathname === '/api/comments' && request.method === 'GET') {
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
