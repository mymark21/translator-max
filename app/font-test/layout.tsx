import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Font Test - Translator Max',
  robots: {
    index: false,
    follow: false,
  },
};

export default function FontTestLayout({ children }: { children: ReactNode }) {
  return children;
}
