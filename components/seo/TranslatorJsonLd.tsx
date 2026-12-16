import type { Translator } from '../../types';
import { TranslatorLocale } from '../../lib/translatorLocalesCore';
import type { SamplePair, TranslatorCategoryMeta } from '../../lib/translatorExperience';

const SITE_URL = 'https://www.translatormax.com';

interface TranslatorJsonLdProps {
  translator: Translator;
  locale: TranslatorLocale;
  path: string;
  category?: TranslatorCategoryMeta;
  ogImageUrl?: string;
  samplePairs?: SamplePair[];
}

const DEFAULT_FEATURE_LIST = [
  'Instant AI streaming translation',
  'One-click example phrases',
  'TXT, Markdown & PDF export',
  'Shareable quote cards',
];

/**
 * Structured data for a tool page.
 *
 * `SoftwareApplication` tells Google the page *is* a working tool (not an
 * article), which is what our visitors are searching for — "X translator",
 * "translate 100 times". `BreadcrumbList` gives the SERP a real 3-level
 * breadcrumb instead of a raw URL.
 *
 * Note: FAQPage markup is deliberately absent — Google restricted FAQ rich
 * results to authoritative government/health sites, so it buys nothing here.
 */
export default function TranslatorJsonLd({
  translator,
  locale,
  path,
  category,
  ogImageUrl,
  samplePairs: _samplePairs,
}: TranslatorJsonLdProps) {
  const url = `${SITE_URL}${path}`;
  const language = locale === 'zh-tw' ? 'zh-TW' : locale;

  const hasTopicCategory = Boolean(category && category.id !== 'general');
  const level2Item = hasTopicCategory && category
    ? {
        '@type': 'ListItem',
        position: 2,
        name: category.label,
        item: `${SITE_URL}/translators/category/${category.slug}`,
      }
    : {
        '@type': 'ListItem',
        position: 2,
        name: 'All Translators',
        item: `${SITE_URL}/translators`,
      };

  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: translator.name,
        description: translator.shortDescription,
        url,
        ...(ogImageUrl ? { image: ogImageUrl } : {}),
        applicationCategory: 'UtilitiesApplication',
        applicationSubCategory: 'Translator',
        operatingSystem: 'Any',
        inLanguage: language,
        isAccessibleForFree: true,
        featureList: DEFAULT_FEATURE_LIST,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        provider: {
          '@type': 'Organization',
          name: 'Translator Max',
          url: SITE_URL,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Translator Max',
            item: SITE_URL,
          },
          level2Item,
          {
            '@type': 'ListItem',
            position: 3,
            name: translator.name,
            item: url,
          },
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      // JSON.stringify output is safe here: the payload is our own content and
      // the only escaping risk (`</script>`) is stripped below.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
