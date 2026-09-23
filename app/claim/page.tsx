import { Suspense } from 'react';
import type { Metadata } from 'next';
import ClaimGiftClient from './ClaimGiftClient';

export const metadata: Metadata = {
  title: 'Claim Your Pro Gift - Translator Max',
  description:
    'Claim your exclusive 30-day Translator Max Pro gift — reserved for early supporters. No credit card required, no automatic charges, cancel-free full access.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function ClaimPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-indigo-600" />
        </div>
      }
    >
      <ClaimGiftClient />
    </Suspense>
  );
}