import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Disclaimers - Translator Max',
  description: 'Important disclaimers about using Translator Max services.',
};

export default function DisclaimersPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link 
          href="/" 
          className="inline-flex items-center text-indigo-600 hover:text-indigo-800 mb-8"
        >
          <ArrowLeft size={16} className="mr-2" />
          Back to home
        </Link>

        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-6">Disclaimers</h1>
          
          <div className="prose max-w-none">
            <p className="text-slate-600 mb-6">Last updated: March 15, 2025</p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">1. Translation Accuracy</h2>
              <p className="text-slate-700 mb-4">
                Translator Max provides translation tools for entertainment and creative purposes only. Our translations:
              </p>
              <ul className="list-disc pl-6 text-slate-700 mb-4">
                <li>Are not intended for official or professional use</li>
                <li>May not be linguistically accurate</li>
                <li>Should not be used for legal, medical, or other professional purposes</li>
                <li>Are provided "as is" without any guarantees of accuracy</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">2. User-Generated Content</h2>
              <p className="text-slate-700 mb-4">
                Custom translators and translations created by users are not endorsed by Translator Max. We are not responsible for:
              </p>
              <ul className="list-disc pl-6 text-slate-700 mb-4">
                <li>The accuracy of user-created translations</li>
                <li>The appropriateness of user-submitted content</li>
                <li>Any consequences resulting from the use of custom translators</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">3. No Professional Advice</h2>
              <p className="text-slate-700 mb-4">
                Our translation tools should not be used as a substitute for professional translation services. For official or professional needs, please consult with certified translators or language experts.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">4. Contact Information</h2>
              <p className="text-slate-700 mb-4">
                For questions about these disclaimers, please contact us at:{' '}
                <a href="mailto:hello@translatormax.com" className="text-indigo-600 hover:text-indigo-800">
                  hello@translatormax.com
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
