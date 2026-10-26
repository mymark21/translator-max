/**
 * Creem webhook handling: HMAC-SHA256 signature verification and event mapping.
 * Runs on Cloudflare Workers, so Web Crypto is used instead of node:crypto.
 */

import type { SubscriptionUpsertInput } from './index';

const encoder = new TextEncoder();

/** Event types that grant (or keep) access. */
const GRANT_EVENTS = new Set([
	'subscription.active',
	'subscription.paid',
	'subscription.trialing',
	'checkout.completed',
]);

/** Event types that revoke access. */
const REVOKE_EVENTS = new Set([
	'subscription.canceled',
	'subscription.expired',
	'subscription.paused',
	'subscription.unpaid',
	'subscription.past_due',
	'subscription.scheduled_cancel',
]);

function toHex(buffer: ArrayBuffer): string {
	const bytes = new Uint8Array(buffer);
	let hex = '';
	for (let i = 0; i < bytes.length; i++) {
		hex += bytes[i].toString(16).padStart(2, '0');
	}
	return hex;
}

/** Compares two equal-length strings without early exit on content mismatch. */
function constantTimeEqual(a: string, b: string): boolean {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) {
		diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
	}
	return diff === 0;
}

/**
 * Verifies the `creem-signature` header: hex HMAC-SHA256 of the raw request body.
 * Returns false when the signature is absent, the secret is empty, or they do not match.
 */
export async function verifyCreemSignature(
	rawBody: string,
	signature: string | null,
	secret: string
): Promise<boolean> {
	if (!signature || !secret) return false;

	const key = await crypto.subtle.importKey(
		'raw',
		encoder.encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(rawBody));
	const expected = toHex(digest);

	return constantTimeEqual(expected, signature.trim().toLowerCase());
}

/** Converts a Creem date field (ISO string, Date instance, or epoch) to an ISO string. */
function parsePeriodEnd(value: unknown): string | undefined {
	let parsed: Date;
	if (value instanceof Date) {
		parsed = value;
	} else if (typeof value === 'string' && value.trim()) {
		parsed = new Date(value);
	} else if (typeof value === 'number' && !isNaN(value)) {
		parsed = new Date(value > 1e11 ? value : value * 1000);
	} else {
		return undefined;
	}
	if (isNaN(parsed.getTime())) return undefined;
	return parsed.toISOString();
}

function readString(value: unknown): string | undefined {
	return typeof value === 'string' && value.trim() ? value : undefined;
}

/**
 * Maps a Creem webhook envelope `{ id, eventType, created_at, object }` to a subscription upsert.
 * Returns null for irrelevant event types, malformed payloads, or a missing email.
 */
export function mapCreemEvent(payload: unknown): SubscriptionUpsertInput | null {
	if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;

	const envelope = payload as Record<string, unknown>;
	const eventType = readString(envelope.eventType)?.trim().toLowerCase();
	const object = envelope.object;

	if (!eventType || !object || typeof object !== 'object' || Array.isArray(object)) return null;

	let status: string;
	if (GRANT_EVENTS.has(eventType)) {
		status = 'active';
	} else if (REVOKE_EVENTS.has(eventType)) {
		status = 'canceled';
	} else {
		return null;
	}

	const resource = object as Record<string, unknown>;
	const metadata = (resource.metadata && typeof resource.metadata === 'object')
		? resource.metadata as Record<string, unknown>
		: {};
	const customer = (resource.customer && typeof resource.customer === 'object')
		? resource.customer as Record<string, unknown>
		: {};
	const product = (resource.product && typeof resource.product === 'object')
		? resource.product as Record<string, unknown>
		: {};

	// `checkout.completed` delivers a checkout session: the real subscription lives in
	// the nested `subscription` object. For `subscription.*` events the resource itself
	// is the subscription, so `sub` falls back to it.
	const nested = (resource.subscription && typeof resource.subscription === 'object' && !Array.isArray(resource.subscription))
		? resource.subscription as Record<string, unknown>
		: undefined;
	const sub = nested ?? resource;
	const subCustomer = (sub.customer && typeof sub.customer === 'object')
		? sub.customer as Record<string, unknown>
		: {};
	const subMetadata = (sub.metadata && typeof sub.metadata === 'object')
		? sub.metadata as Record<string, unknown>
		: {};

	const rawEmail = metadata.email || customer.email || subCustomer.email;
	const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
	if (!email) return null;

	return {
		userId: readString(metadata.userId) ?? readString(subMetadata.userId),
		email,
		subscriptionId: readString(sub.id) ?? readString(resource.id),
		customerId: readString(customer.id) ?? readString(sub.customer) ?? readString(resource.customer),
		productId: readString(product.id) ?? readString(sub.product) ?? readString(resource.product),
		status,
		currentPeriodEnd:
			parsePeriodEnd(sub.current_period_end_date) ?? parsePeriodEnd(resource.current_period_end_date),
	};
}
