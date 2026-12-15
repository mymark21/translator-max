const fs = require('fs');
const path = require('path');

/**
 * 读取 data/redirects.json，返回标准 Next.js redirect 规则数组。
 *
 * - 数据文件与代码解耦：重定向映射全部维护在 data/redirects.json（含
 *   source / destination / permanent / type / reason / addedAt / enabled 审计字段）。
 * - 仅过滤 enabled !== false 的条目；enabled 缺省视为启用。
 * - 使用 statusCode: 301（永久）/ 302（临时）以输出明确的 301 状态码
 *   （Next 的 `permanent: true` 会输出 308，为 SEO 明确使用 301）。
 * - 文件缺失或解析失败时静默降级为空数组，避免阻断构建。
 */
function loadRedirects() {
  const redirectsPath = path.join(__dirname, 'data', 'redirects.json');
  try {
    if (!fs.existsSync(redirectsPath)) {
      return [];
    }
    const raw = fs.readFileSync(redirectsPath, 'utf-8');
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed && parsed.redirects)
        ? parsed.redirects
        : [];
    return list
      .filter((item) => item && item.enabled !== false)
      .filter(
        (item) =>
          typeof item.source === 'string' &&
          item.source.startsWith('/') &&
          typeof item.destination === 'string' &&
          item.destination.startsWith('/'),
      )
      .map((item) => ({
        source: item.source,
        destination: item.destination,
        statusCode: item.permanent === false ? 302 : 301,
      }));
  } catch (error) {
    console.warn(
      `[next.config] Failed to load data/redirects.json: ${error && error.message ? error.message : error}`,
    );
    return [];
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable standalone output for Docker-friendly builds (Dokploy)
  output: 'standalone',
  outputFileTracingRoot: path.resolve(__dirname),
  outputFileTracingIncludes: {
    '/api/export/pdf': [
      './assets/fonts/**/*',
      './node_modules/harfbuzzjs/**/*',
      './node_modules/subset-font/**/*',
    ],
    '/api/export/font-subset': [
      './assets/fonts/**/*',
      './node_modules/harfbuzzjs/**/*',
      './node_modules/subset-font/**/*',
    ],
  },
  serverExternalPackages: ['subset-font'],
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**',
      },
    ],
  },
  env: {
    NEXT_PUBLIC_NOCODB_API_URL: process.env.NEXT_PUBLIC_NOCODB_API_URL,
    // Build-time literal: evaluated when Next.js loads this config (build or
    // dev start) and inlined into both server and client bundles, so the
    // footer year is plain text instead of a runtime expression.
    NEXT_PUBLIC_BUILD_YEAR: String(new Date().getFullYear()),
  },
  async headers() {
    return [
      {
        source: '/:path*.svg',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/:file(favicon\\.ico|apple-touch-icon\\.png|android-chrome-.*\\.png|og-.*\\.png)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/translators.index.json',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, stale-while-revalidate=86400',
          },
        ],
      },
    ];
  },
  async redirects() {
    return loadRedirects();
  },
};

module.exports = nextConfig;
