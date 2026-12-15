import test from 'node:test';
import assert from 'node:assert/strict';
import AD_CONFIG from '../lib/adConfig';
import {
  PRO_HINT_KEY,
  AUTH_HINT_KEY,
  shouldHideAdContainer,
  shouldLoadAdSense,
  shouldMountAdUnit,
} from '../lib/adGuard';

test('shouldLoadAdSense strictly enforces fail-closed Pro & resolution gates', () => {
  assert.equal(shouldLoadAdSense({ isPro: true, resolved: true, statusError: false }), false);
  assert.equal(shouldLoadAdSense({ isPro: true, resolved: false, statusError: false }), false);
  assert.equal(shouldLoadAdSense({ isPro: false, resolved: false, statusError: false }), false);
  assert.equal(shouldLoadAdSense({ isPro: false, resolved: true, statusError: true }), false);
  assert.equal(shouldLoadAdSense({ isPro: false, resolved: true, statusError: false }), true);
});

test('shouldMountAdUnit refuses Pro, unresolved, errored, suppressed, and placeholder states', () => {
  assert.equal(
    shouldMountAdUnit({
      isPro: true,
      resolved: true,
      statusError: false,
      suppressed: false,
      isPlaceholder: false,
    }),
    false
  );
  assert.equal(
    shouldMountAdUnit({
      isPro: false,
      resolved: false,
      statusError: false,
      suppressed: false,
      isPlaceholder: false,
    }),
    false
  );
  assert.equal(
    shouldMountAdUnit({
      isPro: false,
      resolved: true,
      statusError: true,
      suppressed: false,
      isPlaceholder: false,
    }),
    false
  );
  assert.equal(
    shouldMountAdUnit({
      isPro: false,
      resolved: true,
      statusError: false,
      suppressed: true,
      isPlaceholder: false,
    }),
    false
  );
  assert.equal(
    shouldMountAdUnit({
      isPro: false,
      resolved: true,
      statusError: false,
      suppressed: false,
      isPlaceholder: true,
    }),
    false
  );
  assert.equal(
    shouldMountAdUnit({
      isPro: false,
      resolved: true,
      statusError: false,
      suppressed: false,
      isPlaceholder: false,
    }),
    true
  );
});

test('shouldHideAdContainer hides DOM for Pro members, status errors, and creator-suppressed slots', () => {
  assert.equal(shouldHideAdContainer({ isPro: true, statusError: false, suppressed: false }), true);
  assert.equal(shouldHideAdContainer({ isPro: false, statusError: true, suppressed: false }), true);
  assert.equal(shouldHideAdContainer({ isPro: false, statusError: false, suppressed: true }), true);
  assert.equal(shouldHideAdContainer({ isPro: false, statusError: false, suppressed: false }), false);
  assert.equal(PRO_HINT_KEY, 'tm:pro_hint');
  assert.equal(AUTH_HINT_KEY, 'tm:auth_hint');
});

test('AD_CONFIG exposes valid publisher client ID and non-empty numeric slot IDs', () => {
  assert.match(AD_CONFIG.CLIENT_ID, /^ca-pub-\d+$/);
  const slotEntries = Object.entries(AD_CONFIG.SLOTS);
  assert.ok(slotEntries.length >= 13, `Expected >= 13 slots, got ${slotEntries.length}`);
  for (const [name, id] of slotEntries) {
    assert.match(id, /^\d+$/, `Slot ${name} must have a non-empty numeric AdSense unit ID`);
  }
});
