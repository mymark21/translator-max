import { NextRequest, NextResponse } from 'next/server';
import { listTranslatorsTemp } from '../../lib/translatorTempSource';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://translatormax.com';

// 静态路由
const staticRoutes = [
  '/',
  '/translators',
  '/all-languages',
  '/create',
  '/search',
  '/profile',
  '/about',
  '/terms',
  '/privacy-policy',
  '/disclaimers',
  '/feature-requests',
  '/sitemap'
];

export async function GET(request: NextRequest) {
  try {
    const allRoutes = new Set<string>();
    
    // 添加静态路由
    staticRoutes.forEach(route => allRoutes.add(route));
    
    // 获取所有译者并生成动态路由（temp 数据源）
    const translators = await listTranslatorsTemp();
    translators.forEach(translator => {
      allRoutes.add(`/translator/${translator.id}`);
    });
    
    // 添加字母过滤页面
    const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
    letters.forEach(letter => {
      allRoutes.add(`/translators/startwith/${letter}`);
    });
    allRoutes.add('/translators/startwith/special');
    
    // 生成 Sitemap Index XML
    const now = new Date().toISOString();
    
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${baseUrl}/main-sitemap.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${baseUrl}/lang-sitemap.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
</sitemapindex>`;

    return new NextResponse(xml, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600', // 缓存1小时
      },
    });
    
  } catch (error) {
    console.error('生成动态sitemap时出错:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
} 
