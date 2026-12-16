import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms & Conditions - Translator Max',
  description: 'Read our terms and conditions for using the Translator Max platform.',
};

export default function TermsPage() {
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
          <h1 className="text-3xl font-bold text-slate-900 mb-6">Terms & Conditions</h1>
          
          <div className="prose max-w-none">
            <p className="text-slate-600 mb-6">Last updated: March 15, 2025</p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">1. Acceptance of Terms</h2>
              <p className="text-slate-700 mb-4">
                By accessing and using translatormax.com, you accept and agree to be bound by the terms and provision of this agreement.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">2. Use License</h2>
              <p className="text-slate-700 mb-4">
                Permission is granted to temporarily use our translation tools for personal, non-commercial transitory viewing only.
              </p>
              <p className="text-slate-700 mb-4">This is the grant of a license, not a transfer of title, and under this license you may not:</p>
              <ul className="list-disc pl-6 text-slate-700 mb-4">
                <li>Modify or copy the materials</li>
                <li>Use the materials for any commercial purpose</li>
                <li>Attempt to decompile or reverse engineer any software contained on the website</li>
                <li>Remove any copyright or other proprietary notations from the materials</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">3. Acceptable Use Policy for AI Translation &amp; Custom Translators</h2>
              <p className="text-slate-700 mb-4">
                Translator Max provides AI-powered language translation tools and custom translator creation features. You agree to use these features responsibly and strictly in compliance with our{' '}
                <Link href="/acceptable-use-policy" className="text-indigo-600 font-semibold hover:underline">
                  Acceptable Use Policy (AUP)
                </Link>
                .
              </p>
              <p className="text-slate-700 mb-3">You may <strong>not</strong> submit, translate, generate, or create custom translators that contain, encourage, or facilitate:</p>
              <ul className="list-disc pl-6 text-slate-700 mb-4 space-y-1.5 text-sm">
                <li>Illegal acts, violence, terrorism, weapon development, or child sexual abuse material (CSAM)</li>
                <li>Hate speech, discrimination, harassment, defamation, or threats against any individual or group</li>
                <li>Pornography, sexually explicit content, or non-consensual sexual depictions</li>
                <li>Malware, exploit payloads, phishing scams, ransomware, or cyberattack automation</li>
                <li>Financial fraud, deceptive schemes, or impersonation of brands and public figures</li>
                <li>Unauthorized disclosure of non-public personal information (PII) or confidential secrets</li>
                <li>Jailbreaking attempts or prompt instructions designed to bypass AI platform safety filters</li>
              </ul>
              <p className="text-slate-700 text-sm">
                Violations will result in immediate termination of account access, deletion of custom translators, and potential referral to relevant law enforcement agencies. Read our full{' '}
                <Link href="/acceptable-use-policy" className="text-indigo-600 underline">
                  Acceptable Use Policy
                </Link>{' '}
                for complete details.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">4. User Content &amp; Custom Translators</h2>
              <p className="text-slate-700 mb-4">
                Users may submit translations, comments, and custom translator configurations. By submitting content, you grant us a non-exclusive, royalty-free license to host, operate, and distribute your custom translator tools across our platform.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">5. Contact Information</h2>
              <p className="text-slate-700 mb-4">
                Questions about our Terms of Service or Acceptable Use Policy should be sent to:{' '}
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
