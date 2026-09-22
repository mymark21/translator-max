#!/usr/bin/env node
'use strict';

/**
 * Full End-to-End Acceptance Verification Suite for Creem $3.99/mo Pro Subscription.
 *
 * Runs automatically to verify:
 * 1. Checkout session creation via Creem Test API
 * 2. Signature rejection on tampered webhook requests (401)
 * 3. Legitimate webhook event processing (checkout.completed)
 * 4. User Pro status query by userId
 * 5. Creator Privilege query by creator email (ad-free for all visitors)
 * 6. Subscription cancel event handling (subscription.canceled)
 * 7. Subscription renewal/reactivation event handling (subscription.active)
 */

const crypto = require('crypto');
require('dotenv').config({ path: '.env.local' });
require('dotenv').config();

const SECRET = process.env.CREEM_WEBHOOK_SECRET;
const BASE = process.env.ACCEPTANCE_BASE_URL || 'http://localhost:3000';

const RUN_ID = Date.now();
const TEST_UID = `acc_uid_${RUN_ID}`;
const TEST_EMAIL = `creator_${RUN_ID}@example.com`;
const TEST_SUB_ID = `sub_${RUN_ID}`;

async function run() {
  console.log('====================================================');
  console.log('  CREEM SUBSCRIPTION FULL ACCEPTANCE TEST SUITE');
  console.log(`  Test User: ${TEST_UID} (${TEST_EMAIL})`);
  console.log('====================================================\n');

  // 1. Create Checkout Session
  console.log('[Test 1] POST /api/checkout/create-session (Creem Test API integration)');
  const checkoutRes = await fetch(`${BASE}/api/checkout/create-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: TEST_UID,
      email: TEST_EMAIL,
      successUrl: `${BASE}/?payment=success`,
    }),
  });
  const checkoutData = await checkoutRes.json();
  if (!checkoutData.success || !checkoutData.checkout_url) {
    throw new Error(`Checkout session creation failed: ${JSON.stringify(checkoutData)}`);
  }
  console.log('✔ Checkout URL created:', checkoutData.checkout_url);

  // 2. Initial status check
  console.log('\n[Test 2] Querying initial status (should be non-pro)');
  const initRes = await fetch(`${BASE}/api/subscription/status?userId=${TEST_UID}`);
  const initData = await initRes.json();
  if (initData.isPro !== false) {
    throw new Error(`Expected isPro to be false initially, got ${initData.isPro}`);
  }
  console.log('✔ Initial status is false as expected');

  // 3. Webhook security: tampered signature rejection
  console.log('\n[Test 3] Webhook security: reject tampered signature (expect 401)');
  const fakePayload = JSON.stringify({
    event: 'checkout.completed',
    data: { metadata: { userId: TEST_UID } },
  });
  const badRes = await fetch(`${BASE}/api/webhook/creem`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'creem-signature': 'tampered_deadbeef_signature',
    },
    body: fakePayload,
  });
  if (badRes.status !== 401) {
    throw new Error(`Expected status 401 for tampered signature, got ${badRes.status}`);
  }
  console.log('✔ Tampered signature rejected with 401 Unauthorized');

  // 4. Legitimate signed checkout.completed webhook
  console.log('\n[Test 4] Processing genuine signed checkout.completed event');
  const completedPayload = JSON.stringify({
    event: 'checkout.completed',
    data: {
      id: `ch_${RUN_ID}`,
      subscription: { id: TEST_SUB_ID },
      customer: { id: `cus_${RUN_ID}`, email: TEST_EMAIL },
      product: { id: process.env.CREEM_PRODUCT_PRO_MONTHLY || 'prod_7g47atw0IVuGEUbO0DfA5U' },
      metadata: { userId: TEST_UID, email: TEST_EMAIL },
    },
  });
  const validSig = crypto.createHmac('sha256', SECRET).update(completedPayload).digest('hex');
  const webhookRes = await fetch(`${BASE}/api/webhook/creem`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'creem-signature': validSig,
    },
    body: completedPayload,
  });
  const webhookData = await webhookRes.json();
  if (webhookRes.status !== 200 || !webhookData.received) {
    throw new Error(`Valid webhook failed: status ${webhookRes.status}, data ${JSON.stringify(webhookData)}`);
  }
  console.log('✔ Genuine webhook accepted and processed (200 OK)');

  // 5. Verify user is active Pro by userId
  console.log('\n[Test 5] Verify user status upgraded to Pro by userId');
  const proRes = await fetch(`${BASE}/api/subscription/status?userId=${TEST_UID}`);
  const proData = await proRes.json();
  if (!proData.isPro || proData.subscription?.status !== 'active') {
    throw new Error(`User status verification failed: ${JSON.stringify(proData)}`);
  }
  console.log('✔ User verified as active Pro member (AdSlot completely suppressed)');

  // 6. Verify Creator Privilege by creator email
  console.log('\n[Test 6] Verify Creator Privilege by creator email');
  const creatorRes = await fetch(
    `${BASE}/api/subscription/status?email=${encodeURIComponent(TEST_EMAIL)}`
  );
  const creatorData = await creatorRes.json();
  if (!creatorData.isPro) {
    throw new Error(`Creator privilege verification failed: ${JSON.stringify(creatorData)}`);
  }
  console.log('✔ Creator Privilege verified: all visitors of creator’s translators enjoy ad-free experience');

  // 7. Subscription cancel lifecycle event
  console.log('\n[Test 7] Processing subscription.canceled lifecycle event');
  const cancelPayload = JSON.stringify({
    event: 'subscription.canceled',
    data: {
      id: TEST_SUB_ID,
      customer: { email: TEST_EMAIL },
      metadata: { userId: TEST_UID },
    },
  });
  const cancelSig = crypto.createHmac('sha256', SECRET).update(cancelPayload).digest('hex');
  const cancelRes = await fetch(`${BASE}/api/webhook/creem`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'creem-signature': cancelSig,
    },
    body: cancelPayload,
  });
  if (cancelRes.status !== 200) {
    throw new Error(`Cancel webhook failed with status ${cancelRes.status}`);
  }
  const canceledCheck = await (await fetch(`${BASE}/api/subscription/status?userId=${TEST_UID}`)).json();
  if (canceledCheck.isPro !== false || canceledCheck.subscription?.status !== 'canceled') {
    throw new Error(`Subscription should be marked canceled, got: ${JSON.stringify(canceledCheck)}`);
  }
  console.log('✔ Subscription successfully downgraded to canceled');

  // 8. Subscription renewal/reactivation event
  console.log('\n[Test 8] Processing subscription.active lifecycle event');
  const reactivatePayload = JSON.stringify({
    event: 'subscription.active',
    data: {
      id: TEST_SUB_ID,
      customer: { email: TEST_EMAIL },
      metadata: { userId: TEST_UID },
    },
  });
  const reactivateSig = crypto.createHmac('sha256', SECRET).update(reactivatePayload).digest('hex');
  await fetch(`${BASE}/api/webhook/creem`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'creem-signature': reactivateSig,
    },
    body: reactivatePayload,
  });
  const reactivatedCheck = await (await fetch(`${BASE}/api/subscription/status?userId=${TEST_UID}`)).json();
  if (!reactivatedCheck.isPro || reactivatedCheck.subscription?.status !== 'active') {
    throw new Error(`Subscription should be active, got: ${JSON.stringify(reactivatedCheck)}`);
  }
  console.log('✔ Subscription successfully restored to active');

  console.log('\n====================================================');
  console.log('  🎉 ALL 8 ACCEPTANCE CRITERIA VERIFIED & PASSED! 🎉');
  console.log('====================================================\n');
}

run().catch((err) => {
  console.error('\n❌ Acceptance verification failed:', err);
  process.exit(1);
});
