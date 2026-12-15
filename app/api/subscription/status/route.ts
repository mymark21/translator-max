import { NextRequest, NextResponse } from 'next/server';
import { getSubscription, isSubscriptionActive } from '../../../../lib/subscriptionStore';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId') || undefined;
    const email = searchParams.get('email') || undefined;

    if (!userId && !email) {
      return NextResponse.json(
        {
          success: false,
          error: 'Either userId or email query parameter is required',
        },
        { status: 400 }
      );
    }

    const query = { userId, email };
    const subscription = await getSubscription(query);
    const isPro = isSubscriptionActive(subscription);

    return NextResponse.json({ success: true, isPro, subscription });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
