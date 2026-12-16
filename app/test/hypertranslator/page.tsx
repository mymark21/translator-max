import type { Metadata } from 'next';
import ClientHyperTranslatorTest from './Client';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'HyperTranslator Test - Translator Max',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function Page() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-4">HyperTranslator (Test, selectable locale)</h1>
      <p className="mb-6 text-slate-600">Use the selector to preview messages in different locales.</p>
      <ClientHyperTranslatorTest />
    </div>
  );
}
