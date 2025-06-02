import { NextRequest } from 'next/server';

/**
 * 爬虫检测工具
 * 
 * 用于识别可疑的请求模式和User-Agent
 * 注意: 此模块不会阻止谷歌爬虫
 */

/**
 * 已知爬虫的User-Agent关键词列表
 * 注意: 不包含谷歌爬虫关键词
 */
const CRAWLER_KEYWORDS = [
  'bot', 'spider', 'crawler', 'scraper', 'http', 'request', 'python',
  'curl', 'wget', 'axios', 'fetch', 'java', 'go-http', 'ruby', 'perl',
  'phantomjs', 'headless', 'selenium', 'webdriver', 'puppeteer',
  'playwright', 'jsdom', 'cheerio'
];

/**
 * 谷歌爬虫User-Agent关键词
 * 这些关键词用于识别并允许谷歌爬虫
 */
const GOOGLE_CRAWLER_KEYWORDS = [
  'googlebot', 'google-site-verification', 'google web preview',
  'adsbot-google', 'mediapartners-google', 'apis-google'
];

/**
 * 检查请求是否来自爬虫
 * 
 * @param req - Next.js请求对象
 * @returns 是否为爬虫请求的判断结果
 */
export function isCrawler(req: NextRequest): { 
  isCrawler: boolean; 
  isGoogleCrawler: boolean;
  reason?: string 
} {
  const userAgent = req.headers.get('user-agent') || '';
  
  // 检查是否为谷歌爬虫 (允许通过)
  const isGoogleCrawler = GOOGLE_CRAWLER_KEYWORDS.some(keyword => 
    userAgent.toLowerCase().includes(keyword)
  );
  
  if (isGoogleCrawler) {
    return { isCrawler: true, isGoogleCrawler: true };
  }
  
  // 检查是否为其他已知爬虫
  const matchedKeyword = CRAWLER_KEYWORDS.find(keyword => 
    userAgent.toLowerCase().includes(keyword)
  );
  
  if (matchedKeyword) {
    return { 
      isCrawler: true, 
      isGoogleCrawler: false,
      reason: `User-Agent contains crawler keyword: ${matchedKeyword}` 
    };
  }
  
  // 检查空User-Agent (很可能是爬虫)
  if (!userAgent || userAgent.length < 10) {
    return { 
      isCrawler: true, 
      isGoogleCrawler: false,
      reason: 'Empty or very short User-Agent' 
    };
  }
  
  // 检查Accept头 (大多数浏览器会发送特定的Accept头)
  const accept = req.headers.get('accept') || '';
  if (!accept.includes('text/html') && !accept.includes('*/*')) {
    return { 
      isCrawler: true, 
      isGoogleCrawler: false,
      reason: 'Suspicious Accept header' 
    };
  }
  
  // 检查Referer头 (大多数正常请求会有Referer)
  const referer = req.headers.get('referer') || '';
  const host = req.headers.get('host') || '';
  
  // API请求应该有Referer，且通常来自同一域名
  if (req.nextUrl.pathname.startsWith('/api/') && 
      (!referer || (!referer.includes(host) && !isGoogleCrawler))) {
    return { 
      isCrawler: true, 
      isGoogleCrawler: false,
      reason: 'API request without valid Referer' 
    };
  }
  
  // 看起来是正常请求
  return { isCrawler: false, isGoogleCrawler: false };
} 