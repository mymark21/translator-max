import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { saveSubscription } from '../../../../lib/subscriptionStore';

export const runtime = 'nodejs';

function verifySignature(rawBody: string, signature: string | null): boolean {
  if (!signature) return false;

  const secret = process.env.CREEM_WEBHOOK_SECRET;
  if (!secret) return false;

  const computed = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  const computedBuf = Buffer.from(computed, 'utf-8');
  const signatureBuf = Buffer.from(signature, 'utf-8');

  if (computedBuf.length !== signatureBuf.length) return false;

  try {
    return crypto.timingSafeEqual(computedBuf, signatureBuf);
  } catch {
    return false;
  }
}

function pickString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value;
  }
  return undefined;
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('creem-signature');

  if (!verifySignature(rawBody, signature)) {
    return NextResponse.json(
      { success: false, error: 'Invalid signature' },
      { status: 401 }
    );
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid JSON payload' },
      { status: 400 }
    );
  }

  const eventType: string = payload?.eventType || payload?.event || payload?.type || '';
  const eventData = payload?.object || payload?.data || payload;

  const metadata = eventData?.metadata || payload?.metadata || {};

  try {
    if (eventType === 'checkout.completed') {
      const userId = pickString(metadata.userId, metadata.user_id, eventData?.userId);
      const email = pickString(
        metadata.email,
        eventData?.customer?.email,
        eventData?.email
      );
      const subscriptionId = pickString(
        eventData?.subscription?.id,
        eventData?.subscription_id,
        eventData?.subscriptionId
      );
      const customerId = pickString(
        eventData?.customer?.id,
        eventData?.customer_id,
        eventData?.customerId
      );
      const productId = pickString(eventData?.product?.id, eventData?.product_id);
      const currentPeriodEnd = pickString(
        eventData?.subscription?.current_period_end_date,
        eventData?.subscription?.current_period_end,
        eventData?.current_period_end_date,
        eventData?.current_period_end,
        eventData?.currentPeriodEnd
      );

      await saveSubscription({
        userId,
        email,
        subscriptionId,
        customerId,
        productId,
        currentPeriodEnd,
        status: 'active',
      });
    } else if (
      eventType === 'subscription.active' ||
      eventType === 'subscription.paid'
    ) {
      const userId = pickString(metadata.userId, metadata.user_id, eventData?.userId);
      const email = pickString(
        metadata.email,
        eventData?.customer?.email,
        eventData?.email
      );
      const subscriptionId = pickString(eventData?.id, eventData?.subscription_id);
      const customerId = pickString(
        eventData?.customer?.id,
        eventData?.customer_id
      );
      const productId = pickString(eventData?.product?.id, eventData?.product_id);
      const currentPeriodEnd = pickString(
        eventData?.current_period_end_date,
        eventData?.current_period_end,
        eventData?.currentPeriodEnd
      );

      await saveSubscription({
        userId,
        email,
        subscriptionId,
        customerId,
        productId,
        currentPeriodEnd,
        status: 'active',
      });
    } else if (
      eventType === 'subscription.canceled' ||
      eventType === 'subscription.expired'
    ) {
      const userId = pickString(metadata.userId, metadata.user_id, eventData?.userId);
      const email = pickString(
        metadata.email,
        eventData?.customer?.email,
        eventData?.email
      );
      const subscriptionId = pickString(eventData?.id, eventData?.subscription_id);
      const customerId = pickString(
        eventData?.customer?.id,
        eventData?.customer_id
      );

      await saveSubscription({
        userId,
        email,
        subscriptionId,
        customerId,
        status: 'canceled',
      });
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
