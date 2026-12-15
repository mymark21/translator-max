import type { NextRequest } from 'next/server';

/**
 * Resolve the real client IP.
 *
 * Production traffic reaches the app only through Cloudflare (origin firewall
 * allows Cloudflare ranges), so CF-Connecting-IP is authoritative. Fall back
 * to the first X-Forwarded-For hop for local development and tests.
 */
export function getClientIp(req: Request | NextRequest): string {
  const cf = req.headers.get('cf-connecting-ip');
  if (cf && cf.trim()) return cf.trim();

  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }

  const realIp = req.headers.get('x-real-ip');
  if (realIp && realIp.trim()) return realIp.trim();

  return 'unknown';
}

export interface AiRequestLogEntry {
  route: string;
  status: 'start' | 'done' | 'error' | 'blocked';
  ip: string;
  tier?: string;
  uid?: string;
  translatorId?: string;
  inputChars?: number;
  rulesChars?: number;
  outputChars?: number;
  ms?: number;
  detail?: string;
}

/**
 * Metadata-only log line for every AI-backed request. Never logs prompt or
 * output text, tokens, or keys — just enough to spot and trace abuse.
 */
export function logAiRequest(entry: AiRequestLogEntry): void {
  try {
    console.log(`[ai] ${JSON.stringify({ ts: new Date().toISOString(), ...entry })}`);
  } catch {
    // Logging must never break a request.
  }
}
