import test from 'node:test';
import assert from 'node:assert/strict';
import {
  combineAbortSignals,
  createStreamWithRetry,
  isAbortLikeError,
  isTransientAiError,
} from '../lib/aiClient';
import { isSubscriptionActive } from '../lib/subscriptionStore';

test('isTransientAiError classifies retryable statuses/codes vs non-retryable client/abort errors', () => {
  for (const status of [429, 500, 502, 503, 504]) {
    assert.equal(isTransientAiError({ status }), true, `status ${status} should be transient`);
  }
  assert.equal(isTransientAiError({ code: 'ECONNRESET' }), true);
  assert.equal(isTransientAiError({ cause: { code: 'UND_ERR_CONNECT_TIMEOUT' } }), true);
  assert.equal(isTransientAiError({ name: 'TimeoutError' }), true);

  for (const status of [400, 401, 403, 404, 422]) {
    assert.equal(isTransientAiError({ status }), false, `status ${status} must not retry`);
  }
  assert.equal(isTransientAiError({ name: 'AbortError' }), false);
  assert.equal(isAbortLikeError(new DOMException('aborted', 'AbortError')), true);
});

test('createStreamWithRetry retries once on transient error and fails fast on 400 or reqSignal abort', async () => {
  let calls = 0;
  const okRes = await createStreamWithRetry(
    async () => {
      calls++;
      if (calls === 1) {
        const err: any = new Error('temporary 503');
        err.status = 503;
        throw err;
      }
      return 'stream-ok';
    },
    undefined,
    { retryDelayMs: 5, timeoutMs: 2000 }
  );
  okRes.cleanup();
  assert.equal(okRes.stream, 'stream-ok');
  assert.equal(calls, 2);

  let badCalls = 0;
  await assert.rejects(
    () =>
      createStreamWithRetry(
        async () => {
          badCalls++;
          const err: any = new Error('bad request');
          err.status = 400;
          throw err;
        },
        undefined,
        { retryDelayMs: 5, timeoutMs: 2000 }
      ),
    /bad request/
  );
  assert.equal(badCalls, 1);

  const ac = new AbortController();
  ac.abort();
  let abortedCalls = 0;
  await assert.rejects(() =>
    createStreamWithRetry(
      async () => {
        abortedCalls++;
        return 'should-not-run';
      },
      ac.signal
    )
  );
  assert.equal(abortedCalls, 0);
});

test('combineAbortSignals propagates request abort and cleans up cleanly', () => {
  const reqController = new AbortController();
  const { signal, cleanup } = combineAbortSignals(reqController.signal, 30_000);
  assert.equal(signal.aborted, false);
  reqController.abort();
  assert.equal(signal.aborted, true);
  cleanup();
});

test('isSubscriptionActive validates status and period expiration accurately', () => {
  const now = Date.UTC(2026, 11, 15);
  assert.equal(isSubscriptionActive(null, now), false);
  assert.equal(
    isSubscriptionActive(
      { status: 'canceled', createdAt: '', updatedAt: '' },
      now
    ),
    false
  );
  assert.equal(
    isSubscriptionActive(
      {
        status: 'active',
        currentPeriodEnd: new Date(now - 60_000).toISOString(),
        createdAt: '',
        updatedAt: '',
      },
      now
    ),
    false
  );
  assert.equal(
    isSubscriptionActive(
      {
        status: 'active',
        currentPeriodEnd: new Date(now + 86_400_000).toISOString(),
        createdAt: '',
        updatedAt: '',
      },
      now
    ),
    true
  );
});
