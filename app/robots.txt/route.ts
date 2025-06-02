import { NextRequest, NextResponse } from 'next/server';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://translatormax.com';

export async function GET(request: NextRequest) {
  const robotsTxt = `User-agent: *
Allow: /

# Sitemaps
Sitemap: ${baseUrl}/sitemap.xml

# 禁止访问 API 路由和内部目录
Disallow: /api/
Disallow: /_next/
Disallow: /admin/

# 允许搜索引擎访问重要页面
Allow: /translators
Allow: /translator/
Allow: /create
Allow: /search
Allow: /about
`;

  return new NextResponse(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400', // 缓存24小时
    },
  });
} 