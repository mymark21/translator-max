import { Webhook } from '@creem_io/nextjs';
import { saveSubscription } from '../../../../lib/subscriptionStore';
import { buildGrantRecord, buildRevokeRecord } from '../../../../lib/creemWebhook';

export const runtime = 'nodejs';

// SDK 负责验签与事件归一化
const secret = process.env.CREEM_WEBHOOK_SECRET || '';

export const POST = secret
  ? Webhook({
      webhookSecret: secret,
      onGrantAccess: async (ctx) => {
        await saveSubscription(buildGrantRecord(ctx));
      },
      onRevokeAccess: async (ctx) => {
        await saveSubscription(buildRevokeRecord(ctx));
      },
    })
  : async () =>
      new Response(
        JSON.stringify({ success: false, error: 'Webhook secret not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
