import { SITE_NAME, SITE_URL } from '@/lib/siteConfig';
import { HOME_FAQS } from '@/components/home/FAQSection';

export default function HomeJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: SITE_NAME,
        description:
          'Free AI translator across 65+ languages with tone control, context disambiguation, voice, and layout-preserving PDF, Markdown & TXT translation.',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/search?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/android-chrome-512x512.png`,
        },
        sameAs: [
          'https://x.com/seokong88',
          'https://www.pinterest.com/TranslatorMax/',
          'https://medium.com/@seoKong',
        ],
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE_URL}/#app`,
        name: 'Translator Max AI Translator',
        url: `${SITE_URL}/`,
        applicationCategory: 'UtilitiesApplication',
        applicationSubCategory: 'Translator',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        featureList: [
          '65+ languages with automatic language detection',
          '5 AI tone modes: Standard, Natural, Formal, Casual, Concise',
          'Context-aware disambiguation hint',
          'Layout-preserving PDF, Markdown, and TXT file translation',
          'Voice dictation and text-to-speech playback',
          'Local-first translation history and saved phrases',
          '500+ specialty & dialect translators and custom translator builder',
        ],
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        provider: {
          '@id': `${SITE_URL}/#organization`,
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: HOME_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
    />
  );
}
