import { NextRequest, NextResponse } from 'next/server';
import { grantGiftPro, hasClaimedGift } from '../../../../lib/subscriptionStore';
import { isEmailWhitelisted } from '../../../../lib/giftWhitelist';

export const runtime = 'nodejs';

const STATIC_GIFT_CODES = ['VIP_FOUNDER_GIFT', 'FOUNDER30'];

function normalizeGiftCode(code: unknown): string {
  return typeof code === 'string' ? code.trim() : '';
}

function isValidGiftCode(code: string): boolean {
  if (!code) return false;
  if (STATIC_GIFT_CODES.includes(code)) return true;

  const envSecret = process.env.GIFT_CLAIM_SECRET;
  if (envSecret && code === envSecret.trim()) return true;

  return false;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      giftCode?: string;
      userId?: string;
      email?: string;
    };

    const { userId, email } = body || {};
    const giftCode = normalizeGiftCode(body?.giftCode);

    if (!userId && !email) {
      return NextResponse.json(
        { success: false, error: 'Missing userId or email' },
        { status: 400 }
      );
    }

    if (typeof email !== 'string' || !isEmailWhitelisted(email)) {
      return NextResponse.json(
        {
          success: false,
          notWhitelisted: true,
          error: 'This gift is reserved for invited early community members.',
        },
        { status: 403 }
      );
    }

    if (!isValidGiftCode(giftCode)) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired gift code.' },
        { status: 400 }
      );
    }

    const { claimed, record } = await hasClaimedGift({ userId, email, giftCode });
    if (claimed && record) {
      return NextResponse.json({
        success: false,
        alreadyClaimed: true,
        error: 'You have already claimed your Pro gift.',
        expiresAt: record.currentPeriodEnd ?? null,
      });
    }

    const result = await grantGiftPro({
      userId,
      email,
      days: 30,
      giftCode,
      note: 'Gift claim',
    });

    return NextResponse.json({
      success: true,
      message: '30 Days of TranslatorMax Pro successfully activated!',
      expiresAt: result.expiresAt,
      isPro: true,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
