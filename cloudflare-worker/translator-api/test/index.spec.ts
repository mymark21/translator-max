import { env, createExecutionContext } from 'cloudflare:test';
import { describe, it, expect, beforeAll } from 'vitest';
import worker, { getTurnstileSecret } from '../src';

describe('turnstile secret resolution', () => {
	it('uses TURNSTILE_SECRET from env when configured', () => {
		const resolved = getTurnstileSecret({ TURNSTILE_SECRET: 'configured-secret' } as any);
		expect(resolved).toBe('configured-secret');
	});

	it('falls back to the built-in secret when TURNSTILE_SECRET is missing', () => {
		const resolved = getTurnstileSecret({} as any);
		expect(typeof resolved).toBe('string');
		expect(resolved.length).toBeGreaterThan(0);
		expect(resolved).not.toBe('configured-secret');
	});
});

describe('worker core endpoints and subscription auth', () => {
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

	it('GET /health returns 200 with ok status', async () => {
		const req = new Request('http://example.com/health');
		const res = await worker.fetch(req, env, createExecutionContext());
		expect(res.status).toBe(200);
		const data = (await res.json()) as any;
		expect(data?.status).toBe('ok');
	});

	it('GET /api/subscriptions/get returns 401 without x-internal-secret', async () => {
		const req = new Request('http://example.com/api/subscriptions/get?email=a@b.com');
		const res = await worker.fetch(req, { ...env, INTERNAL_API_SECRET: 'test' } as any, createExecutionContext());
		expect(res.status).toBe(401);
	});

	it('GET /api/subscriptions/get returns 401 with wrong secret', async () => {
		const req = new Request('http://example.com/api/subscriptions/get?email=a@b.com', {
			headers: { 'x-internal-secret': 'wrong' },
		});
		const res = await worker.fetch(req, { ...env, INTERNAL_API_SECRET: 'test' } as any, createExecutionContext());
		expect(res.status).toBe(401);
	});

	it('GET /api/subscriptions/get returns 503 when INTERNAL_API_SECRET missing in env', async () => {
		const req = new Request('http://example.com/api/subscriptions/get?email=a@b.com', {
			headers: { 'x-internal-secret': 'test' },
		});
		const envWithoutSecret = { ...env };
		delete (envWithoutSecret as any).INTERNAL_API_SECRET;
		const res = await worker.fetch(req, envWithoutSecret as any, createExecutionContext());
		expect(res.status).toBe(503);
	});

	it('GET /api/subscriptions/get succeeds with correct secret (not 401/503)', async () => {
		const req = new Request('http://example.com/api/subscriptions/get?email=a@b.com', {
			headers: { 'x-internal-secret': 'test' },
		});
		const res = await worker.fetch(req, { ...env, INTERNAL_API_SECRET: 'test' } as any, createExecutionContext());
		expect(res.status).not.toBe(401);
		expect(res.status).not.toBe(503);
		expect(res.status).toBe(200);
	});
});
