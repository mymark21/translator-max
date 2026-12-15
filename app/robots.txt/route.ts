import { NextResponse } from 'next/server';
import { SITE_URL } from '../../lib/siteConfig';

export const dynamic = 'force-static';

const DISALLOWED_PATHS = [
  '/api/',
  '/_next/',
  '/admin/',
  '/test/',
  '/font-test/',
  '/profile',
  '/claim',
  '/my-translator/',
];

const CRAWLER_AGENTS = [
  'Googlebot',
  'Bingbot',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'PerplexityBot',
  'Applebot',
];

export async function GET() {
  const disallowBlock = DISALLOWED_PATHS.map((p) => `Disallow: ${p}`).join('\n');

  const agentSections = CRAWLER_AGENTS.map(
    (agent) => `User-agent: ${agent}\nAllow: /\n${disallowBlock}`
  ).join('\n\n');

  const robotsTxt = `# Robots.txt for Translator Max
# Canonical host: ${SITE_URL}

User-agent: *
Allow: /
${disallowBlock}

${agentSections}

Sitemap: ${SITE_URL}/sitemap.xml
`;

  return new NextResponse(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
