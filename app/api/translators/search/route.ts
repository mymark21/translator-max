import { NextRequest } from 'next/server';
import { listTranslatorsTemp } from '../../../../lib/translatorTempSource';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    // 避免过短查询触发无效请求
    if (!q || q.length < 2) {
      return Response.json({ translators: [], total: 0 }, {
        headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=1200' }
      });
    }

    const all = await listTranslatorsTemp();
    const filtered = all.filter((t) =>
      t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
    );

    // 返回精简字段，减少传输体积
    const slim = filtered.slice(0, Math.max(1, Math.min(limit, 1000))).map((t) => ({
      id: t.id,
      name: t.name,
      shortDescription: (t.shortDescription || '').slice(0, 160),
      imageSrc: t.imageSrc,
    }));

    return Response.json({ translators: slim, total: filtered.length }, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' }
    });
  } catch (err: any) {
    return new Response(err?.message || 'Internal Server Error', { status: 500 });
  }
}
