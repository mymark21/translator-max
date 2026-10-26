import type { GrantAccessContext, RevokeAccessContext } from '@creem_io/nextjs';

export function toIsoString(value: unknown): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? undefined : value.toISOString();
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    const d = new Date(trimmed);
    return isNaN(d.getTime()) ? undefined : d.toISOString();
  }
  return undefined;
}

function extractRecordBase(ctx: GrantAccessContext | RevokeAccessContext) {
  const metadata =
    ctx && typeof ctx === 'object' && 'metadata' in ctx
      ? (ctx.metadata as Record<string, unknown> | undefined)
      : undefined;

  const userId =
    typeof metadata?.userId === 'string' && metadata.userId.trim()
      ? metadata.userId.trim()
      : undefined;

  const metaEmail =
    typeof metadata?.email === 'string' && metadata.email.trim()
      ? metadata.email.trim()
      : undefined;
  const customerEmail =
    typeof ctx?.customer?.email === 'string' && ctx.customer.email.trim()
      ? ctx.customer.email.trim()
      : undefined;
  const email = metaEmail || customerEmail;

  const subscriptionId =
    typeof ctx?.id === 'string' && ctx.id.trim() ? ctx.id.trim() : undefined;
  const customerId =
    typeof ctx?.customer?.id === 'string' && ctx.customer.id.trim()
      ? ctx.customer.id.trim()
      : undefined;
  const productId =
    typeof ctx?.product?.id === 'string' && ctx.product.id.trim()
      ? ctx.product.id.trim()
      : undefined;
  const currentPeriodEnd = toIsoString(ctx?.current_period_end_date);

  return {
    userId,
    email,
    subscriptionId,
    customerId,
    productId,
    currentPeriodEnd,
  };
}

export function buildGrantRecord(ctx: GrantAccessContext) {
  return {
    ...extractRecordBase(ctx),
    status: 'active' as const,
  };
}

export function buildRevokeRecord(ctx: RevokeAccessContext) {
  return {
    ...extractRecordBase(ctx),
    status: 'canceled' as const,
  };
}
