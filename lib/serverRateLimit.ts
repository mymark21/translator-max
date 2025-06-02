import { NextRequest, NextResponse } from 'next/server';

/**
 * 请求限流信息接口
 * 用于记录每个IP的请求次数和上次重置时间
 */
interface RateLimitInfo {
  count: number;      // 当前时间窗口内的请求次数
  lastReset: number;  // 上次重置计数器的时间戳
}

/**
 * 内存存储请求计数
 * 注意: 服务器重启时会重置所有计数
 * 生产环境建议替换为Redis等持久化存储
 */
const requests = new Map<string, RateLimitInfo>();

// 限流配置
const WINDOW_SIZE_MS = 60 * 1000;        // 时间窗口大小: 1分钟
const MAX_REQUESTS_PER_WINDOW = 30;      // 每个窗口允许的最大请求数: 30次/分钟

/**
 * 服务器端请求限流函数
 * 
 * 基于IP地址的简单限流实现，同时允许谷歌爬虫无限制访问
 * 
 * @param req - Next.js请求对象
 * @returns 包含限流状态和重试时间的对象
 */
export function serverRateLimit(req: NextRequest) {
  // 获取客户端IP地址
  // 在代理环境(如Vercel)中使用x-forwarded-for
  const ip = req.headers.get('x-forwarded-for') || req.ip || 'unknown';

  // 检查是否为搜索引擎爬虫(特别是谷歌爬虫)
  const userAgent = req.headers.get('user-agent') || '';
  
  // 谷歌爬虫识别 - 允许所有谷歌爬虫变体无限制访问
  // Googlebot (标准网页爬虫)
  // Googlebot-Image (图片爬虫)
  // Googlebot-Mobile (移动网页爬虫)
  // Googlebot-News (新闻爬虫)
  // Googlebot-Video (视频爬虫)
  if (userAgent.includes('Googlebot') || 
      userAgent.includes('Google-Site-Verification') ||
      userAgent.includes('Google Web Preview')) {
    // 优先处理谷歌爬虫，不进行任何限制
    return { limited: false };
  }

  const now = Date.now();
  let info = requests.get(ip);

  if (!info || now - info.lastReset > WINDOW_SIZE_MS) {
    // 重置或初始化此IP的计数
    info = { count: 1, lastReset: now };
    requests.set(ip, info);
  } else {
    // 增加请求计数
    info.count++;
    if (info.count > MAX_REQUESTS_PER_WINDOW) {
      // 超出限制，返回限流信息
      return { 
        limited: true, 
        retryAfter: Math.ceil((info.lastReset + WINDOW_SIZE_MS - now) / 1000) 
      };
    }
  }

  // 未超出限制
  return { limited: false };
} 