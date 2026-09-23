import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

interface CreateSessionBody {
  productId?: string;
  userId?: string;
  email?: string;
  successUrl?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as CreateSessionBody;
    const { userId, email, successUrl } = body || {};

    const apiKey = process.env.CREEM_API_KEY;
    const baseUrl =
      process.env.CREEM_API_BASE_URL || 'https://test-api.creem.io/v1';
    const productId =
      body?.productId ||
      process.env.CREEM_PRODUCT_PRO_MONTHLY ||
      process.env.NEXT_PUBLIC_CREEM_PRODUCT_PRO_MONTHLY;

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: 'CREEM_API_KEY is not configured' },
        { status: 500 }
      );
    }

    if (!productId) {
      return NextResponse.json(
        { success: false, error: 'productId is not configured' },
        { status: 400 }
      );
    }

    let cleanSuccessUrl = successUrl;
    if (cleanSuccessUrl) {
      try {
        cleanSuccessUrl = new URL(cleanSuccessUrl).toString();
      } catch {
        // keep as is
      }
    }

    const response = await fetch(`${baseUrl}/checkouts`, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        product_id: productId,
        metadata: { userId, email },
        success_url: cleanSuccessUrl,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message =
        (data && (data.message || data.error)) ||
        `Creem checkout request failed with status ${response.status}`;
      return NextResponse.json(
        { success: false, error: message },
        { status: response.status }
      );
    }

    return NextResponse.json({
      success: true,
      checkout_url: data.checkout_url,
      session_id: data.id,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
