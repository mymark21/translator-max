import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy - Translator Max',
  description:
    'How Translator Max collects, uses, shares, stores and protects your information, including cookies, advertising, analytics, data retention and your privacy rights.',
};

const LAST_UPDATED = 'October 23, 2026';
const CONTACT_EMAIL = 'hello@translatormax.com';
const DEVELOPER_EMAIL = 'tangchijin@gmail.com';

export default function PrivacyPolicyPage() {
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
          <h1 className="text-3xl font-bold text-slate-900 mb-6">Privacy Policy</h1>

          <div className="prose max-w-none">
            <p className="text-slate-600 mb-2">
              <strong>Last updated:</strong> {LAST_UPDATED}
            </p>
            <p className="text-slate-600 mb-8">
              This Privacy Policy explains how Translator Max collects, uses, shares, stores and
              protects information when you visit{' '}
              <a href="https://www.translatormax.com" className="text-indigo-600 hover:text-indigo-800">
                www.translatormax.com
              </a>{' '}
              (the &ldquo;Site&rdquo;) or use any of its translation and text tools (the
              &ldquo;Service&rdquo;).
            </p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">1. Who We Are</h2>
              <p className="text-slate-700 mb-4">
                Translator Max (&ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) is an
                independently operated website that provides AI-assisted translation between more
                than 60 languages, together with related text-transformation tools. For the purposes
                of the EU/UK General Data Protection Regulation (&ldquo;GDPR&rdquo;) and the
                California Consumer Privacy Act (&ldquo;CCPA&rdquo;), we act as the data controller
                for the personal information described in this policy.
              </p>
              <p className="text-slate-700 mb-4">
                You can reach us at any time using the contact details in Section 12. The Service is
                intended for a general audience and is not directed to children under 13 years of
                age.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                2. Information We Collect
              </h2>
              <p className="text-slate-700 mb-4">
                We collect only the information we need to run the Service. The categories are:
              </p>

              <h3 className="text-lg font-semibold text-slate-800 mb-2">2.1 Information you give us</h3>
              <ul className="list-disc pl-6 text-slate-700 mb-4">
                <li>
                  <strong>Account information.</strong> If you create an account or sign in, we
                  receive your email address, a display name if you provide one, the sign-in method
                  used (Google or email and password), your email-verification status, and a unique
                  user identifier. If you sign in with Google, Google shares your basic profile
                  (name, email address and profile picture URL) with us. Passwords for email
                  accounts are handled and stored in hashed form by our authentication provider; we
                  never see or store your plaintext password.
                </li>
                <li>
                  <strong>Translation and tool input.</strong> The text, source language and target
                  language you submit in order to receive a translation or generated output.
                </li>
                <li>
                  <strong>Comments and feature requests.</strong> If you post a comment or submit a
                  feature request, we store the name and email address you provide (if any), the
                  content of your submission, the page it relates to, and the time it was submitted.
                </li>
                <li>
                  <strong>Support correspondence.</strong> The content of any message you send us by
                  email, including your email address and any attachments.
                </li>
                <li>
                  <strong>Payment and subscription information.</strong> If you purchase a paid plan,
                  our payment provider collects your payment details. We do not receive or store your
                  full card number. We do receive your email address, plan tier, subscription status,
                  renewal date and a transaction identifier.
                </li>
              </ul>

              <h3 className="text-lg font-semibold text-slate-800 mb-2">
                2.2 Information collected automatically
              </h3>
              <ul className="list-disc pl-6 text-slate-700 mb-4">
                <li>
                  <strong>Usage data.</strong> Pages and language pairs you view, features you use,
                  referral URLs, session duration, and interactions such as clicks and scroll depth.
                </li>
                <li>
                  <strong>Device and technical data.</strong> IP address, browser type and version,
                  operating system, device type, screen size, language preference, and a truncated or
                  approximate location derived from your IP address (typically city level).
                </li>
                <li>
                  <strong>Server logs.</strong> Requests to our Site and to our translation API are
                  logged by our hosting and security providers, primarily for security, abuse
                  prevention and troubleshooting.
                </li>
              </ul>

              <h3 className="text-lg font-semibold text-slate-800 mb-2">
                2.3 Information we do not collect
              </h3>
              <p className="text-slate-700 mb-4">
                We do not collect government identifiers, biometric data, precise GPS location,
                health data, or the contents of your device. We do not ask for or store your Google
                password. We do not sell personal information, and we do not use the text you
                translate to build advertising profiles.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                3. How We Use Your Information
              </h2>
              <p className="text-slate-700 mb-4">We use the information described above to:</p>
              <ul className="list-disc pl-6 text-slate-700 mb-4">
                <li>Provide the Service, including producing translations and generated outputs;</li>
                <li>
                  Create and maintain your account, verify your email address, and keep you signed
                  in;
                </li>
                <li>
                  Publish, moderate and display comments and feature requests, and respond to them;
                </li>
                <li>Process payments, manage subscriptions, and provide customer support;</li>
                <li>
                  Understand aggregate usage so we can improve translation quality, page performance
                  and the usability of the Site;
                </li>
                <li>
                  Display advertising that keeps the Service free for most users, and measure whether
                  those ads are shown and seen;
                </li>
                <li>
                  Protect the Service against spam, scraping, fraud and abuse, including through
                  bot-detection challenges on submission forms;
                </li>
                <li>
                  Comply with legal obligations and enforce our Terms &amp; Conditions.
                </li>
              </ul>
              <p className="text-slate-700 mb-4">
                Where the GDPR applies, we rely on the following legal bases: performance of a
                contract (providing the Service you request), our legitimate interests (securing and
                improving the Service, and funding it through advertising), your consent (where
                required for analytics or advertising cookies, and for marketing emails), and
                compliance with legal obligations.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                4. Cookies, Advertising and Analytics
              </h2>
              <p className="text-slate-700 mb-4">
                We and our partners use cookies, local storage and similar technologies. Cookies are
                small text files placed on your device. The categories we use are:
              </p>
              <ul className="list-disc pl-6 text-slate-700 mb-4">
                <li>
                  <strong>Strictly necessary.</strong> Required for the Site and the Service to
                  function, for example keeping you signed in (session tokens are stored in your
                  browser by our authentication provider) and protecting forms against abuse.
                </li>
                <li>
                  <strong>Analytics.</strong> We use Google Analytics 4 (GA4), which sets cookies
                  such as <code>_ga</code> and <code>_ga_*</code> to distinguish browsers and
                  sessions for up to two years, and records page views and aggregated interaction
                  data. We also run a self-hosted Umami instance, which is cookieless and records
                  only aggregate page-view statistics.
                </li>
                <li>
                  <strong>Advertising.</strong> We display ads through Google AdSense. Google and its
                  partners may use cookies and device identifiers, including the DoubleClick cookie
                  and identifiers such as <code>__gads</code> and <code>__gpi</code>, to serve,
                  limit, measure and personalise ads, including ads based on your prior visits to
                  this and other websites. Google&rsquo;s use of advertising cookies enables it and
                  its partners to serve ads based on your visits to this Site and/or other sites on
                  the Internet.
                </li>
              </ul>
              <p className="text-slate-700 mb-4">
                You can control or delete cookies through your browser settings, and you can opt out
                of personalised advertising by visiting{' '}
                <a
                  href="https://www.google.com/settings/ads"
                  className="text-indigo-600 hover:text-indigo-800"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Google Ads Settings
                </a>{' '}
                or{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  className="text-indigo-600 hover:text-indigo-800"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  aboutads.info
                </a>
                . Blocking cookies may affect how parts of the Site work, but the core translation
                tools remain usable. Where local law requires consent before non-essential cookies
                are set, we ask for that consent before enabling the relevant categories.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                5. How We Share Information
              </h2>
              <p className="text-slate-700 mb-4">
                We do not sell your personal information. We share it only with service providers
                that process it on our behalf or as described below:
              </p>
              <div className="overflow-x-auto mb-4">
                <table className="min-w-full text-sm text-slate-700 border border-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left px-3 py-2 border-b border-slate-200">Provider</th>
                      <th className="text-left px-3 py-2 border-b border-slate-200">Purpose</th>
                      <th className="text-left px-3 py-2 border-b border-slate-200">Data involved</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="px-3 py-2 border-b border-slate-200">Google (Firebase Authentication)</td>
                      <td className="px-3 py-2 border-b border-slate-200">Account creation and sign-in</td>
                      <td className="px-3 py-2 border-b border-slate-200">Email, display name, user ID, sign-in provider</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 border-b border-slate-200">Google (Analytics 4, AdSense)</td>
                      <td className="px-3 py-2 border-b border-slate-200">Analytics and advertising</td>
                      <td className="px-3 py-2 border-b border-slate-200">Cookie identifiers, IP address, device data, page views</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 border-b border-slate-200">DeepSeek</td>
                      <td className="px-3 py-2 border-b border-slate-200">AI model inference for translations</td>
                      <td className="px-3 py-2 border-b border-slate-200">The text you submit, source and target language</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 border-b border-slate-200">Cloudflare</td>
                      <td className="px-3 py-2 border-b border-slate-200">CDN, security, bot protection, database hosting</td>
                      <td className="px-3 py-2 border-b border-slate-200">IP address, request metadata, comments and feature requests</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 border-b border-slate-200">Creem</td>
                      <td className="px-3 py-2 border-b border-slate-200">Payment processing and subscription management</td>
                      <td className="px-3 py-2 border-b border-slate-200">Email, payment details, transaction data</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 border-b border-slate-200">Umami (self-hosted)</td>
                      <td className="px-3 py-2 border-b border-slate-200">Cookieless aggregate analytics</td>
                      <td className="px-3 py-2 border-b border-slate-200">Page URL, referrer, truncated device data</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-slate-700 mb-4">
                We may also disclose information when required by law, to respond to lawful requests
                from public authorities, to protect our rights or the safety of users, or as part of
                a merger, acquisition or sale of assets, in which case we will notify affected users.
                Comments and feature requests you choose to publish are visible to other visitors;
                please do not include sensitive information in them.
              </p>
              <p className="text-slate-700 mb-4">
                Third-party providers, including Google, may process data under their own privacy
                policies. You can review them at{' '}
                <a
                  href="https://policies.google.com/privacy"
                  className="text-indigo-600 hover:text-indigo-800"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  policies.google.com/privacy
                </a>
                .
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">6. Data Retention</h2>
              <p className="text-slate-700 mb-4">
                We keep personal information only for as long as it is needed for the purpose it was
                collected for:
              </p>
              <ul className="list-disc pl-6 text-slate-700 mb-4">
                <li>
                  <strong>Translation text:</strong> processed in memory to produce the response and
                  not stored in our database. It may exist transiently in provider logs for a short
                  period as part of normal request handling.
                </li>
                <li>
                  <strong>Account data:</strong> retained while your account is active. If you delete
                  your account, we remove or anonymise it within 30 days, except for records we must
                  keep for legal, tax or fraud-prevention reasons.
                </li>
                <li>
                  <strong>Comments and feature requests:</strong> retained until the content is
                  removed or you ask us to delete it.
                </li>
                <li>
                  <strong>Subscription and transaction records:</strong> retained for as long as
                  required by tax and accounting law, typically up to 7 years.
                </li>
                <li>
                  <strong>Analytics data:</strong> aggregated or de-identified usage data for up to
                  14 months. Server and security logs for up to 30 days.
                </li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                7. How We Protect Your Information
              </h2>
              <p className="text-slate-700 mb-4">
                All traffic to the Site is encrypted in transit using TLS. Data at rest is stored in
                our providers&rsquo; encrypted systems, and access to production systems is limited to
                the operators who need it, protected by individual credentials and, where available,
                multi-factor authentication. API keys and other secrets are stored as server-side
                environment variables and are never exposed to the browser. Passwords are stored only
                as salted hashes by our authentication provider. Submission forms are protected by
                bot-detection challenges to prevent spam and abuse.
              </p>
              <p className="text-slate-700 mb-4">
                No method of transmission or storage is completely secure. If we become aware of a
                breach that affects your personal data, we will notify affected users and the
                relevant authorities without undue delay, as required by applicable law.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                8. Your Privacy Rights
              </h2>
              <p className="text-slate-700 mb-4">
                Depending on where you live, you may have some or all of the following rights:
              </p>
              <ul className="list-disc pl-6 text-slate-700 mb-4">
                <li>
                  <strong>Access and portability:</strong> obtain a copy of the personal information
                  we hold about you in a portable format;
                </li>
                <li>
                  <strong>Correction:</strong> have inaccurate or incomplete information corrected;
                </li>
                <li>
                  <strong>Deletion:</strong> ask us to delete your personal information and your
                  account;
                </li>
                <li>
                  <strong>Restriction and objection:</strong> ask us to restrict or stop processing
                  your information, including for direct marketing;
                </li>
                <li>
                  <strong>Withdraw consent:</strong> change or withdraw cookie and marketing consent
                  at any time, without affecting processing carried out before withdrawal;
                </li>
                <li>
                  <strong>Non-discrimination:</strong> California residents have the right not to be
                  discriminated against for exercising their privacy rights. We do not sell or share
                  personal information for cross-context behavioural advertising in a way that
                  triggers an opt-out right without offering the controls described in Section 4.
                </li>
              </ul>
              <p className="text-slate-700 mb-4">
                To exercise any of these rights, email us at {CONTACT_EMAIL}. We will respond within
                the timeframe required by applicable law, normally 30 days, and may ask you to verify
                your identity before acting. You also have the right to lodge a complaint with your
                local data-protection authority (for example the supervisory authority in your EU or
                UK country of residence).
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                9. Children&rsquo;s Privacy
              </h2>
              <p className="text-slate-700 mb-4">
                The Service is not directed to children under 13 years of age, and we do not knowingly
                collect personal information from children under 13 (or under the minimum age of
                digital consent in your jurisdiction). If you believe a child has provided us with
                personal information, contact us and we will delete it promptly. Accounts found to
                belong to under-age users will be closed.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                10. International Data Transfers
              </h2>
              <p className="text-slate-700 mb-4">
                We operate globally and use service providers located in the United States and other
                countries. Your information may therefore be processed in a country other than your
                own, where data-protection laws may differ. Where we transfer personal data out of
                the European Economic Area or the United Kingdom, we rely on appropriate safeguards
                such as the European Commission&rsquo;s Standard Contractual Clauses and, where
                applicable, the EU&ndash;US Data Privacy Framework as implemented by our providers.
                You may request more information about these safeguards by contacting us.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">
                11. Changes to This Policy
              </h2>
              <p className="text-slate-700 mb-4">
                We may update this Privacy Policy to reflect changes in the Service or in applicable
                law. The &ldquo;Last updated&rdquo; date at the top of this page shows when the
                current version took effect. If we make material changes that affect your rights, we
                will provide a prominent notice on the Site or by email to registered users before the
                changes take effect. Continued use of the Service after an update means you accept the
                revised policy.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">12. Contact Us</h2>
              <p className="text-slate-700 mb-4">
                If you have any questions about this Privacy Policy, or want to exercise any of the
                rights described above, please contact us at:
              </p>
              <ul className="list-none pl-0 text-slate-700 mb-4">
                <li>
                  <strong>Email:</strong>{' '}
                  <a href={`mailto:${CONTACT_EMAIL}`} className="text-indigo-600 hover:text-indigo-800">
                    {CONTACT_EMAIL}
                  </a>
                </li>
                <li>
                  <strong>Developer contact:</strong>{' '}
                  <a href={`mailto:${DEVELOPER_EMAIL}`} className="text-indigo-600 hover:text-indigo-800">
                    {DEVELOPER_EMAIL}
                  </a>
                </li>
                <li>
                  <strong>Website:</strong>{' '}
                  <a href="https://www.translatormax.com" className="text-indigo-600 hover:text-indigo-800">
                    www.translatormax.com
                  </a>
                </li>
              </ul>
              <p className="text-slate-700 mb-4">
                We aim to answer every privacy request within 30 days. See also our{' '}
                <Link href="/terms" className="text-indigo-600 hover:text-indigo-800">
                  Terms &amp; Conditions
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
