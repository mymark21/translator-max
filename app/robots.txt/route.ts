import { NextRequest, NextResponse } from 'next/server';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://translatormax.com';

export async function GET(request: NextRequest) {
  const robotsTxt = `# Robots.txt for Translator Max
# Welcome search engines and AI assistants to crawl our translation tool website

User-agent: *
Allow: /

# Allow OpenAI crawlers
User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

# Allow Anthropic crawlers
User-agent: Claude-Web
Allow: /

User-agent: ClaudeBot
Allow: /

# Allow other major search engines
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Slurp
Allow: /

User-agent: DuckDuckBot
Allow: /

User-agent: Baiduspider
Allow: /

User-agent: YandexBot
Allow: /

# Rate limiting to prevent server overload
Crawl-delay: 1

# Disallow access to API routes and internal directories
Disallow: /api/
Disallow: /_next/
Disallow: /admin/

# Allow search engines to access important pages
Allow: /translators
Allow: /translator/
Allow: /create
Allow: /search
Allow: /about

# Sitemap location
Sitemap: ${baseUrl}/sitemap.xml

# Friendly note: This is an open-source translation tool project
# If you encounter any issues while crawling, please contact us through our project repository
`;

  return new NextResponse(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400', // 缓存24小时
    },
  });
} 