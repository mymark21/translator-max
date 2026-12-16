import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldAlert, Ban, AlertTriangle, Scale, Mail } from 'lucide-react';
import { Metadata } from 'next';
import { SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Acceptable Use Policy - Translator Max',
  description:
    'Read our Acceptable Use Policy governing AI translation services, custom translator creation, and user submissions on Translator Max.',
  alternates: {
    canonical: `${SITE_URL}/acceptable-use-policy`,
  },
};

export default function AcceptableUsePolicyPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center text-indigo-600 hover:text-indigo-800 mb-8 font-medium transition-colors"
        >
          <ArrowLeft size={16} className="mr-2" />
          Back to home
        </Link>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-8 sm:p-12">
          {/* Header */}
          <div className="border-b border-slate-100 pb-8 mb-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 border border-rose-200/80 px-3 py-1 text-xs font-semibold text-rose-700 mb-4">
              <ShieldAlert size={14} className="text-rose-600" />
              Safety &amp; Compliance Standards
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Acceptable Use Policy
            </h1>
            <p className="mt-3 text-sm text-slate-500">
              Last updated: March 23, 2026 • Applies to all AI translation features, API access, and custom translator tools.
            </p>
          </div>

          <div className="space-y-10 text-slate-700 leading-relaxed text-sm sm:text-base">
            {/* 1. Purpose and Scope */}
            <section>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                1. Purpose and Scope
              </h2>
              <p>
                Translator Max provides artificial intelligence translation tools, language conversion utilities, and a platform for users to create and share custom AI translators. This Acceptable Use Policy (&quot;AUP&quot;) defines the mandatory rules and boundaries governing all content submitted to, processed by, or generated through our services.
              </p>
              <p className="mt-3">
                By accessing Translator Max, using our translation endpoints, or creating custom translators, you agree to strictly comply with this policy and our{' '}
                <Link href="/terms" className="text-indigo-600 hover:underline">
                  Terms &amp; Conditions
                </Link>
                .
              </p>
            </section>

            {/* 2. Prohibited Content and Conduct */}
            <section>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Ban size={22} className="text-rose-600" />
                2. Prohibited Content and Uses
              </h2>
              <p className="mb-4">
                You may <strong>not</strong> use Translator Max to submit, translate, generate, publish, share, or promote any of the following categories of content:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                  <h3 className="font-semibold text-slate-900 mb-1.5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    Illegal Acts &amp; Violence
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Content promoting, facilitating, or encouraging illegal activities, terrorism, weapons manufacturing, violence, human trafficking, or child sexual abuse material (CSAM).
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                  <h3 className="font-semibold text-slate-900 mb-1.5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    Hate Speech &amp; Harassment
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Targeted harassment, threats, defamation, bullying, or slurs inciting hostility against individuals or groups based on race, ethnicity, religion, sexual orientation, disability, or gender.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                  <h3 className="font-semibold text-slate-900 mb-1.5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    Sexually Explicit Content
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Pornographic material, sexually explicit depictions, non-consensual sexual content, or content designed for sexual exploitation.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                  <h3 className="font-semibold text-slate-900 mb-1.5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    Cyberattacks &amp; Malware
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Creating or obfuscating malicious code, exploits, phishing pages, ransomware, spyware, or attempting unauthorized system intrusion.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                  <h3 className="font-semibold text-slate-900 mb-1.5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    Fraud &amp; Impersonation
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Impersonating individuals, institutions, or official brands without authorization, facilitating scam operations, or generating deceptive financial documents.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                  <h3 className="font-semibold text-slate-900 mb-1.5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    Privacy &amp; PII Violations
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Publishing or processing non-public personally identifiable information (PII), national IDs, passwords, or confidential trade secrets without explicit consent.
                  </p>
                </div>
              </div>
            </section>

            {/* 3. Custom Translator Creator Obligations */}
            <section className="bg-indigo-50/60 rounded-xl p-6 border border-indigo-100">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                <AlertTriangle size={20} className="text-indigo-600" />
                3. Rules for Creating Custom Translators
              </h2>
              <p className="text-slate-700">
                Users utilizing our custom translator creator feature (available at <Link href="/create" className="text-indigo-600 font-medium hover:underline">/create</Link>) must adhere to specific creator obligations:
              </p>
              <ul className="mt-3 space-y-2.5 list-disc pl-5 text-sm text-slate-700">
                <li>
                  <strong>No Jailbreaking / Filter Evasion:</strong> You must not configure custom instructions, prompts, or style rules intended to bypass safety filters or instruct the AI to generate prohibited content.
                </li>
                <li>
                  <strong>Appropriate Naming &amp; Slugs:</strong> Translator titles, descriptions, and URL slugs must not contain offensive language, trademark-infringing names, or deceptive claims.
                </li>
                <li>
                  <strong>Creator Responsibility:</strong> You are accountable for public translators published under your account. Translator Max reserves the right to immediately unpublish or delete any tool that violates this policy.
                </li>
              </ul>
            </section>

            {/* 4. Monitoring and Enforcement */}
            <section>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Scale size={20} className="text-slate-700" />
                4. Monitoring, Enforcement &amp; Termination
              </h2>
              <p>
                We employ automated safety filtering, rate limiting, and human moderation to ensure platform integrity. If a violation is identified, we may take immediate action, including:
              </p>
              <ul className="mt-3 space-y-2 list-disc pl-5 text-slate-700">
                <li>Immediate blocking or refusal to process the non-compliant translation request.</li>
                <li>Immediate removal, unpublishing, or deletion of the offending custom translator tool.</li>
                <li>Temporary or permanent suspension of user accounts, API access, and Pro subscriptions without refund.</li>
                <li>Reporting serious criminal offenses (such as child exploitation or credible terror threats) to appropriate law enforcement authorities.</li>
              </ul>
            </section>

            {/* 5. Reporting Violations */}
            <section className="border-t border-slate-100 pt-8">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Mail size={20} className="text-indigo-600" />
                5. How to Report a Violation
              </h2>
              <p>
                If you encounter any translator, comment, or translation output on Translator Max that violates this Acceptable Use Policy, please report it immediately to our trust and safety team:
              </p>
              <p className="mt-3 font-medium text-slate-900">
                Email:{' '}
                <a
                  href="mailto:hello@translatormax.com"
                  className="text-indigo-600 hover:text-indigo-800 underline"
                >
                  hello@translatormax.com
                </a>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Please include the URL of the translator, the date/time of observation, and a brief description of the violation. We review all reports within 24–48 hours.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
