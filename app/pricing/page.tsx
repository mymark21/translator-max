import { Metadata } from 'next';
import PricingClient from './PricingClient';

export const metadata: Metadata = {
  title: 'Pricing & Plans - Translator Max Pro',
  description:
    'Simple, transparent pricing for Translator Max. Enjoy unlimited free translations or upgrade to Pro for $3.99/mo to remove all ads and enable creator privileges.',
  openGraph: {
    title: 'Pricing & Plans - Translator Max Pro',
    description:
      'Simple, transparent pricing for Translator Max. Enjoy unlimited free translations or upgrade to Pro for $3.99/mo with 100% ad-free browsing.',
    url: 'https://translatormax.com/pricing',
    siteName: 'Translator Max',
  },
  alternates: {
    canonical: 'https://translatormax.com/pricing',
  },
};

export default function PricingPage() {
  return <PricingClient />;
}
