import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { serverRateLimit } from './lib/serverRateLimit';
import { isCrawler } from './utils/crawlerDetection';
import { DEFAULT_TRANSLATOR_LOCALE, isTranslatorLocale } from './lib/translatorLocalesCore';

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

  // 步骤3: 为翻译器页面注入语言请求头，便于SSR设置 <html lang="...">
  // 路由规则：/translator/[id] => 默认 en；/translator/[locale]/[id] => 对应 locale
  let detectedLocale = DEFAULT_TRANSLATOR_LOCALE;
  if (url.startsWith('/translator/')) {
    const segments = url.split('/'); // ['', 'translator', maybeLocaleOrId, maybeId]
    if (segments.length >= 4 && isTranslatorLocale(segments[2])) {
      detectedLocale = segments[2] as any;
    }
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-locale', detectedLocale);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  // 如果是谷歌爬虫，添加优化响应头（与上方逻辑并存）
  if (crawlerCheck.isGoogleCrawler) {
    response.headers.set('X-Robots-Tag', 'all');
    response.headers.set('Cache-Control', 'public, max-age=3600');
  }
  
  // 对于其他请求，正常处理
  return response;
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
