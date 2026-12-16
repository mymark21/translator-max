import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { listTranslatorsTemp } from '../../lib/translatorTempSource';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'HTML Sitemap - Translator Max',
  description: 'A complete map of all pages on the Translator Max website.',
};

export default async function SitemapPage() {
  const translators = await listTranslatorsTemp();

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
          <h1 className="text-3xl font-bold text-slate-900 mb-6">HTML Sitemap</h1>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <section>
              <h2 className="text-xl font-semibold text-slate-800 mb-4">Main Pages</h2>
              <ul className="space-y-2 text-slate-700">
                <li>
                  <Link href="/" className="text-indigo-600 hover:text-indigo-800">Home</Link>
                </li>
                <li>
                  <Link href="/translators" className="text-indigo-600 hover:text-indigo-800">All Translators</Link>
                </li>
                <li>
                  <Link href="/create" className="text-indigo-600 hover:text-indigo-800">Create Your Own</Link>
                </li>
                <li>
                  <Link href="/search" className="text-indigo-600 hover:text-indigo-800">Search</Link>
                </li>
              </ul>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-slate-800 mb-4">Legal</h2>
              <ul className="space-y-2 text-slate-700">
                <li>
                  <Link href="/privacy-policy" className="text-indigo-600 hover:text-indigo-800">Privacy Policy</Link>
                </li>
                <li>
                  <Link href="/terms" className="text-indigo-600 hover:text-indigo-800">Terms & Conditions</Link>
                </li>
                <li>
                  <Link href="/acceptable-use-policy" className="text-indigo-600 hover:text-indigo-800">Acceptable Use Policy</Link>
                </li>
                <li>
                  <Link href="/disclaimers" className="text-indigo-600 hover:text-indigo-800">Disclaimers</Link>
                </li>
              </ul>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-slate-800 mb-4">Company</h2>
              <ul className="space-y-2 text-slate-700">
                <li>
                  <Link href="/about" className="text-indigo-600 hover:text-indigo-800">About Us</Link>
                </li>
                <li>
                  <Link href="/feature-requests" className="text-indigo-600 hover:text-indigo-800">Feature Requests</Link>
                </li>
                <li>
                  <a 
                    href="mailto:hello@translatormax.com"
                    className="text-indigo-600 hover:text-indigo-800"
                  >
                    Contact Us
                  </a>
                </li>
              </ul>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-slate-800 mb-4">Translators</h2>
              <ul className="space-y-2 text-slate-700">
                {translators.map((translator) => (
                  <li key={translator.id}>
                    <Link 
                      href={`/translator/${translator.id}`}
                      className="text-indigo-600 hover:text-indigo-800"
                    >
                      {translator.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
