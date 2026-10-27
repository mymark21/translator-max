import { env, createExecutionContext } from 'cloudflare:test';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import worker, { turnstileFailure, verifyTurnstile } from '../src';

describe('turnstileFailure mapper', () => {
	it('maps timeout-or-duplicate to 409 TURNSTILE_DUPLICATE (row 1)', () => {
		const result = turnstileFailure({ ok: false, codes: ['timeout-or-duplicate'] });
		expect(result).toEqual({
			status: 409,
			code: 'TURNSTILE_DUPLICATE',
			message: 'That verification already expired or was already used. Please verify again.',
		});
	});

	it('maps invalid-input-secret to 500 TURNSTILE_MISCONFIGURED (row 2)', () => {
		const result = turnstileFailure({ ok: false, codes: ['invalid-input-secret'] });
		expect(result).toEqual({
			status: 500,
			code: 'TURNSTILE_MISCONFIGURED',
			message: 'Verification is temporarily unavailable. Please try again later.',
		});
	});

	it('maps anything else (e.g. invalid-input-response) to 403 TURNSTILE_FAILED (row 3)', () => {
		const result = turnstileFailure({ ok: false, codes: ['invalid-input-response'] });
		expect(result).toEqual({
			status: 403,
			code: 'TURNSTILE_FAILED',
			message: 'Verification failed. Please try again.',
		});
	});

	it('maps network-error to 403 TURNSTILE_FAILED (row 4)', () => {
		const result = turnstileFailure({ ok: false, codes: ['network-error'] });
		expect(result).toEqual({
			status: 403,
			code: 'TURNSTILE_FAILED',
			message: 'Verification failed. Please try again.',
		});
	});

	it('maps empty codes array to 403 TURNSTILE_FAILED', () => {
		const result = turnstileFailure({ ok: false, codes: [] });
		expect(result).toEqual({
			status: 403,
			code: 'TURNSTILE_FAILED',
			message: 'Verification failed. Please try again.',
		});
	});
});

describe('verifyTurnstile function', () => {
	const originalFetch = globalThis.fetch;

	afterEach(() => {
		globalThis.fetch = originalFetch;
		vi.restoreAllMocks();
	});

	it('returns ok: true when siteverify succeeds', async () => {
		globalThis.fetch = vi.fn(async () => {
			return new Response(JSON.stringify({ success: true }), {
				status: 200,
				headers: { 'Content-Type': 'application/json' },
			});
		}) as any;

		const result = await verifyTurnstile('valid-token', '1.2.3.4', env as any);
		expect(result).toEqual({ ok: true });
	});

	it('returns ok: false with error codes when siteverify fails', async () => {
		globalThis.fetch = vi.fn(async () => {
			return new Response(
				JSON.stringify({ success: false, 'error-codes': ['timeout-or-duplicate'] }),
				{ status: 200, headers: { 'Content-Type': 'application/json' } }
			);
		}) as any;

		const result = await verifyTurnstile('reused-token', '1.2.3.4', env as any);
		expect(result).toEqual({ ok: false, codes: ['timeout-or-duplicate'] });
	});

	it('returns ok: false with network-error when siteverify throws network failure', async () => {
		globalThis.fetch = vi.fn(async () => {
			throw new Error('Connection refused / DNS failure');
		}) as any;

		const result = await verifyTurnstile('any-token', '1.2.3.4', env as any);
		expect(result).toEqual({ ok: false, codes: ['network-error'] });
	});
});

describe('Worker endpoints Turnstile integration', () => {
	const originalFetch = globalThis.fetch;

	beforeEach(() => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		globalThis.fetch = originalFetch;
		vi.restoreAllMocks();
	});

	it('/api/reply returns 409 + TURNSTILE_DUPLICATE for a reused token', async () => {
		globalThis.fetch = vi.fn(async () => {
			return new Response(
				JSON.stringify({ success: false, 'error-codes': ['timeout-or-duplicate'] }),
				{ status: 200, headers: { 'Content-Type': 'application/json' } }
			);
		}) as any;

		const req = new Request('http://example.com/api/reply', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				email: 'test@example.com',
				reply_content: 'hello',
				turnstile_token: 'reused-token',
			}),
		});

		const res = await worker.fetch(req, env, createExecutionContext());
		expect(res.status).toBe(409);
		const data = (await res.json()) as any;
		expect(data).toEqual({
			code: 'TURNSTILE_DUPLICATE',
			error: 'That verification already expired or was already used. Please verify again.',
		});
	});

	it('/api/reply returns 500 + TURNSTILE_MISCONFIGURED for a bad secret', async () => {
		globalThis.fetch = vi.fn(async () => {
			return new Response(
				JSON.stringify({ success: false, 'error-codes': ['invalid-input-secret'] }),
				{ status: 200, headers: { 'Content-Type': 'application/json' } }
			);
		}) as any;

		const req = new Request('http://example.com/api/reply', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				email: 'test@example.com',
				reply_content: 'hello',
				turnstile_token: 'valid-token',
			}),
		});

		const res = await worker.fetch(req, env, createExecutionContext());
		expect(res.status).toBe(500);
		const data = (await res.json()) as any;
		expect(data).toEqual({
			code: 'TURNSTILE_MISCONFIGURED',
			error: 'Verification is temporarily unavailable. Please try again later.',
		});
	});

	it('/api/reply returns 403 + TURNSTILE_FAILED otherwise (e.g. invalid response)', async () => {
		globalThis.fetch = vi.fn(async () => {
			return new Response(
				JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }),
				{ status: 200, headers: { 'Content-Type': 'application/json' } }
			);
		}) as any;

		const req = new Request('http://example.com/api/reply', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				email: 'test@example.com',
				reply_content: 'hello',
				turnstile_token: 'bad-token',
			}),
		});

		const res = await worker.fetch(req, env, createExecutionContext());
		expect(res.status).toBe(403);
		const data = (await res.json()) as any;
		expect(data).toEqual({
			code: 'TURNSTILE_FAILED',
			error: 'Verification failed. Please try again.',
		});
	});

	it('/api/reply returns 403 + TURNSTILE_FAILED when siteverify throws network failure (never unhandled 500)', async () => {
		globalThis.fetch = vi.fn(async () => {
			throw new Error('Network error connecting to challenges.cloudflare.com');
		}) as any;

		const req = new Request('http://example.com/api/reply', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				email: 'test@example.com',
				reply_content: 'hello',
				turnstile_token: 'any-token',
			}),
		});

		const res = await worker.fetch(req, env, createExecutionContext());
		expect(res.status).toBe(403);
		const data = (await res.json()) as any;
		expect(data).toEqual({
			code: 'TURNSTILE_FAILED',
			error: 'Verification failed. Please try again.',
		});
	});

	it('/api/feature-requests applies turnstileFailure mapping correctly', async () => {
		globalThis.fetch = vi.fn(async () => {
			return new Response(
				JSON.stringify({ success: false, 'error-codes': ['timeout-or-duplicate'] }),
				{ status: 200, headers: { 'Content-Type': 'application/json' } }
			);
		}) as any;

		const req = new Request('http://example.com/api/feature-requests', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				name: 'Test',
				email: 'test@example.com',
				featureRequest: 'A new feature',
				turnstile_token: 'reused-token',
			}),
		});

		const res = await worker.fetch(req, env, createExecutionContext());
		expect(res.status).toBe(409);
		const data = (await res.json()) as any;
		expect(data).toEqual({
			code: 'TURNSTILE_DUPLICATE',
			error: 'That verification already expired or was already used. Please verify again.',
		});
	});
});
