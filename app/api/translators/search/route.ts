import { NextRequest } from 'next/server';
import { listTranslatorsTemp } from '../../../../lib/translatorTempSource';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    if (!q) {
      return Response.json({ translators: [] });
    }

    const all = await listTranslatorsTemp();
    const filtered = all.filter((t) =>
      t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
    );

    const slim = filtered.slice(0, Math.max(1, Math.min(limit, 1000))).map((t) => ({
      id: t.id,
      name: t.name,
      shortDescription: t.shortDescription,
      description: t.description,
      imageSrc: t.imageSrc,
    }));

    return Response.json({ translators: slim, total: filtered.length });
  } catch (err: any) {
    return new Response(err?.message || 'Internal Server Error', { status: 500 });
  }
}

