import { Metadata } from 'next';
import { SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Create Your Own Custom AI Translator - Translator Max',
  description: 'Build your own custom AI translator in seconds with tailored rules and tone, and share it with the world.',
  alternates: {
    canonical: `${SITE_URL}/create`,
  },
};
