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
    
    // 生成 XML
    const now = new Date().toISOString();
    const sortedRoutes = Array.from(allRoutes).sort();
    
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

    sortedRoutes.forEach(route => {
      // 确定优先级和更新频率
      let priority = '0.5';
      let changefreq = 'weekly';
      
      if (route === '/') {
        priority = '1.0';
        changefreq = 'daily';
      } else if (route === '/translators' || route === '/create' || route === '/all-languages') {
        priority = '0.8';
        changefreq = 'daily';
      } else if (route.startsWith('/translator/')) {
        priority = '0.7';
        changefreq = 'weekly';
      } else if (route.includes('/terms') || route.includes('/privacy') || route.includes('/disclaimers')) {
        priority = '0.3';
        changefreq = 'monthly';
      }
      
      xml += `
  <url>
    <loc>${baseUrl}${route}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
    });

    xml += `
</urlset>`;

    return new NextResponse(xml, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600', // 缓存1小时
      },
    });
    
  } catch (error) {
    console.error('生成main sitemap时出错:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
