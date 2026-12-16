import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import { getTranslatorByIdTemp } from '@/lib/translatorTempSource';
import { getLocalizedTranslator } from '@/lib/translatorContent';
import { normalizeTranslatorLocale } from '@/lib/translatorLocalesCore';
import { getTranslatorExperience } from '@/lib/translatorExperience';

export const runtime = 'nodejs';

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

const OG_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
};

const FEATURE_PILLS = ['65+ Languages', 'Instant Streaming', 'No Sign-up Required'] as const;

function truncateText(text: string, maxLength: number): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return `${cleaned.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function isValidTranslatorId(id: string): boolean {
  return Boolean(id) && !id.includes('..') && !id.includes('/') && !id.includes('\\');
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const rawId = searchParams.get('id')?.trim() || '';
  const normalizedLocale = normalizeTranslatorLocale(searchParams.get('locale') || undefined);
  let sampleSrc = searchParams.get('sampleSrc')?.trim() || '';
  let sampleDst = searchParams.get('sampleDst')?.trim() || '';
  let badgeLabel = 'Free AI Tool · Instant';

  let title = 'Translator Max — Free AI Translator';
  let subtitle =
    'Translate text instantly with context-aware AI across 65+ languages, creative tones, and specialized styles.';

  if (isValidTranslatorId(rawId)) {
    try {
      const baseTranslator = await getTranslatorByIdTemp(rawId, normalizedLocale);
      if (baseTranslator) {
        const { translator } = getLocalizedTranslator(baseTranslator, normalizedLocale);
        const experience = getTranslatorExperience(
          translator.id,
          translator.name,
          translator.shortDescription
        );
        if (experience.category.id !== 'general') {
          badgeLabel = `${experience.category.shortLabel} · Free AI`;
        }
        if (!sampleSrc && !sampleDst && experience.samplePairs.length > 0) {
          sampleSrc = experience.samplePairs[0].source;
          sampleDst = experience.samplePairs[0].target;
        }
        if (translator.name?.trim()) {
          title = truncateText(translator.name, 56);
        }
        if (translator.shortDescription?.trim()) {
          subtitle = truncateText(
            translator.shortDescription,
            sampleSrc && sampleDst ? 110 : 135
          );
        }
      }
    } catch {
      // Fall back gracefully to the branded default card when lookup fails.
    }
  }

  const hasSample = Boolean(sampleSrc && sampleDst);

  return new ImageResponse(
    (
      <div
        style={{
          width: OG_WIDTH,
          height: OG_HEIGHT,
          display: 'flex',
          padding: 44,
          background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 24,
            boxShadow: '0 20px 50px rgba(15, 23, 42, 0.08)',
            padding: '48px 56px',
          }}
        >
          {/* Top Row */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#4f46e5',
                  color: '#ffffff',
                  borderRadius: 9999,
                  padding: '8px 20px',
                  fontSize: 18,
                  fontWeight: 700,
                  letterSpacing: '-0.01em',
                }}
              >
                Translator Max
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#eef2ff',
                  border: '1px solid #c7d2fe',
                  color: '#4338ca',
                  borderRadius: 9999,
                  padding: '8px 18px',
                  fontSize: 17,
                  fontWeight: 600,
                }}
              >
                {badgeLabel}
              </div>
            </div>
          </div>

          {/* Center Content */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              width: '100%',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: 54,
                fontWeight: 700,
                color: '#0f172a',
                lineHeight: 1.15,
                letterSpacing: '-0.025em',
              }}
            >
              {title}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: 24,
                color: '#475569',
                lineHeight: 1.45,
                marginTop: 18,
              }}
            >
              {subtitle}
            </div>

            {hasSample ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  marginTop: 22,
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 14,
                  padding: '12px 18px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    fontSize: 17,
                    color: '#64748b',
                  }}
                >
                  {truncateText(sampleSrc, 42)}
                </div>
                <div
                  style={{
                    display: 'flex',
                    fontSize: 17,
                    fontWeight: 700,
                    color: '#4f46e5',
                  }}
                >
                  →
                </div>
                <div
                  style={{
                    display: 'flex',
                    fontSize: 17,
                    fontWeight: 600,
                    color: '#0f172a',
                  }}
                >
                  {truncateText(sampleDst, 48)}
                </div>
              </div>
            ) : null}
          </div>

          {/* Bottom Bar */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              borderTop: '1px solid #f1f5f9',
              paddingTop: 24,
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
              }}
            >
              {FEATURE_PILLS.map((label) => (
                <div
                  key={label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    color: '#334155',
                    borderRadius: 9999,
                    padding: '8px 16px',
                    fontSize: 16,
                    fontWeight: 600,
                  }}
                >
                  {label}
                </div>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                fontSize: 20,
                fontWeight: 700,
                color: '#4f46e5',
                letterSpacing: '-0.01em',
              }}
            >
              www.translatormax.com
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      headers: OG_CACHE_HEADERS,
    },
  );
}
