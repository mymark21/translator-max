import { Metadata } from 'next';
import PricingClient from './PricingClient';
import { SITE_NAME, SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Pricing & Plans - Translator Max Pro',
  description:
    'Simple, transparent pricing for Translator Max. Enjoy unlimited free translations or upgrade to Pro for $3.99/mo to remove all ads and enable creator privileges.',
  openGraph: {
    title: 'Pricing & Plans - Translator Max Pro',
    description:
      'Simple, transparent pricing for Translator Max. Enjoy unlimited free translations or upgrade to Pro for $3.99/mo with 100% ad-free browsing.',
    url: `${SITE_URL}/pricing`,
    siteName: SITE_NAME,
  },
  alternates: {
    canonical: `${SITE_URL}/pricing`,
  },
};

export default function PricingPage() {
  return <PricingClient />;
}
