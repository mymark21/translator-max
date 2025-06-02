import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { serverRateLimit } from './lib/serverRateLimit';
import { isCrawler } from './utils/crawlerDetection';

/**
 * 全局中间件 - 反爬虫策略
 * 
 * 此中间件整合了多层防护机制:
 * 1. 爬虫检测 - 识别并处理可疑请求
 * 2. 请求限流 - 防止单一IP发送过多请求
 * 3. 谷歌爬虫优化 - 确保谷歌爬虫可以顺畅访问
 * 4. 核心数据保护 - 阻止对敏感JSON文件的直接访问
 * 
 * @param request - Next.js请求对象
 */
export function middleware(request: NextRequest) {
  const url = request.nextUrl.pathname;

  // 阻止任何对data目录下JSON文件的直接访问
  // 特别是阻止对translators-setting.json的访问
  if (url.includes('/data/') && url.endsWith('.json')) {
    return new NextResponse('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain',
      },
    });
  }
  
  // 步骤1: 爬虫检测
  const crawlerCheck = isCrawler(request);
  
  // 如果是谷歌爬虫，添加优化响应头
  if (crawlerCheck.isGoogleCrawler) {
    const response = NextResponse.next();
    
    // 告诉爬虫可以自由爬取
    response.headers.set('X-Robots-Tag', 'all');
    
    // 添加缓存控制，帮助谷歌更有效地爬取
    response.headers.set('Cache-Control', 'public, max-age=3600');
    
    return response;
  }
  
  // 如果是其他爬虫且访问API，则拒绝请求
  // 注意: 我们只阻止对API的爬虫请求，允许爬虫访问页面内容
  if (crawlerCheck.isCrawler && request.nextUrl.pathname.startsWith('/api/')) {
    return new NextResponse('Access Denied', {
      status: 403,
      headers: {
        'Content-Type': 'text/plain',
      },
    });
  }
  
  // 步骤2: 对API路由应用限流
  if (request.nextUrl.pathname.startsWith('/api/')) {
    // 应用限流逻辑
    const { limited, retryAfter } = serverRateLimit(request);
    
    if (limited) {
      // 返回429状态码，表示请求过多
      return new NextResponse('Too Many Requests', {
        status: 429,
        headers: {
          'Retry-After': String(retryAfter || 60),
          'Content-Type': 'text/plain',
        },
      });
    }
  }
  
  // 对于其他请求，正常处理
  return NextResponse.next();
}

/**
 * 配置中间件匹配规则
 * 
 * 仅对API路由和页面路由应用中间件
 * 静态资源(如images, fonts等)不应用中间件以提高性能
 */
export const config = {
  matcher: [
    // 匹配所有API路由
    '/api/:path*',
    // 匹配所有页面路由，但排除静态资源
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}; 