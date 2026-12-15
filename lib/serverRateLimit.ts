import { NextRequest } from 'next/server';
import { getClientIp } from './requestMeta';

interface RateLimitInfo {
  count: number;
  lastReset: number;
  windowMs: number;
}

/**
 * In-memory counters. Single-container deployment; counts reset on restart.
 * Bounded so a flood of distinct keys cannot grow it without limit.
 */
const buckets = new Map<string, RateLimitInfo>();
const MAX_BUCKETS = 50_000;

const WINDOW_SIZE_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 30; // per IP, across all AI endpoints

function prune(now: number): void {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [key, info] of buckets) {
    if (now - info.lastReset > info.windowMs) buckets.delete(key);
  }
  // Still oversized after pruning stale entries: drop oldest insertion order.
  while (buckets.size > MAX_BUCKETS) {
    const oldest = buckets.keys().next().value;
    if (oldest === undefined) break;
    buckets.delete(oldest);
  }
}

function hit(key: string, windowMs: number, max: number) {
  const now = Date.now();
  let info = buckets.get(key);

  if (!info || now - info.lastReset > windowMs) {
    info = { count: 1, lastReset: now, windowMs };
    buckets.set(key, info);
    prune(now);
    return { limited: false };
  }

  info.count++;
  if (info.count > max) {
    return {
      limited: true,
      retryAfter: Math.max(1, Math.ceil((info.lastReset + windowMs - now) / 1000)),
    };
  }
  return { limited: false };
}

/**
 * Per-IP request limit for AI endpoints.
 *
 * Keys on CF-Connecting-IP (the origin only accepts Cloudflare traffic), not
 * on the client-controlled X-Forwarded-For header. No crawler UA exemption:
 * search crawlers have no reason to call these APIs.
 */
export function serverRateLimit(req: NextRequest) {
  return hit(`ip:${getClientIp(req)}`, WINDOW_SIZE_MS, MAX_REQUESTS_PER_WINDOW);
}

/** Per-user rolling 24h action limit for authenticated AI endpoints. */
export function serverUserDailyLimit(uid: string, action: string, max: number) {
  return hit(`daily:${action}:${uid}`, 24 * 60 * 60 * 1000, max);
}
