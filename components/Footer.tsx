import React from 'react';
import { InstantLink } from './ui';

// Inlined as a literal string at build time (see next.config.js `env`), and
// rendered as a single text node below so the HTML contains plain static text.
const COPYRIGHT_YEAR =
  process.env.NEXT_PUBLIC_BUILD_YEAR ?? String(new Date().getFullYear());

const LINK_CLASS =
  'text-sm text-slate-400 hover:text-white transition-colors duration-200';

const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Tools &amp; Translators
            </h3>
            <ul className="space-y-2.5">
              <li>
                <InstantLink href="/translators" className={LINK_CLASS}>
                  All 500+ Translators
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/all-languages" className={LINK_CLASS}>
                  All 65+ Languages
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/file/ai-pdf-translator" className={LINK_CLASS}>
                  AI PDF Translator
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/file/ai-markdown-translator" className={LINK_CLASS}>
                  AI Markdown Translator
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/file/ai-txt-translator" className={LINK_CLASS}>
                  AI TXT Translator
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/create" className={LINK_CLASS}>
                  Create Your Own
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/profile" className={LINK_CLASS}>
                  My Own Translators
                </InstantLink>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Legal
            </h3>
            <ul className="space-y-2.5">
              <li>
                <InstantLink href="/privacy-policy" className={LINK_CLASS}>
                  Privacy Policy
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/terms" className={LINK_CLASS}>
                  Terms &amp; Conditions
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/acceptable-use-policy" className={LINK_CLASS}>
                  Acceptable Use Policy
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/disclaimers" className={LINK_CLASS}>
                  Disclaimers
                </InstantLink>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Company
            </h3>
            <ul className="space-y-2.5">
              <li>
                <InstantLink href="/about" className={LINK_CLASS}>
                  About Us
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/blog" className={LINK_CLASS}>
                  Blog
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/pricing" className={LINK_CLASS}>
                  Pricing &amp; Plans
                </InstantLink>
              </li>
              <li>
                <InstantLink href="/feature-requests" className={LINK_CLASS}>
                  Feature Requests
                </InstantLink>
              </li>
              <li>
                <a href="mailto:hello@translatormax.com" className={LINK_CLASS}>
                  Contact Us
                </a>
              </li>
              <li>
                <InstantLink href="/sitemap" className={LINK_CLASS}>
                  HTML Sitemap
                </InstantLink>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Connect With Us
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              Join our community of language enthusiasts and creative thinkers!
            </p>
            <div className="flex space-x-4">
              <a
                href="https://x.com/seokong88"
                className="text-slate-400 hover:text-white transition-colors duration-200"
                title="X (Twitter)"
              >
                <span className="sr-only">X (Twitter)</span>
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" />
                </svg>
              </a>
              <a
                href="https://www.pinterest.com/TranslatorMax/"
                className="text-slate-400 hover:text-white transition-colors duration-200"
                title="Pinterest"
              >
                <span className="sr-only">Pinterest</span>
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z" />
                </svg>
              </a>
              <a
                href="https://medium.com/@seoKong"
                className="text-slate-400 hover:text-white transition-colors duration-200"
              >
                <span className="sr-only">Medium</span>
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4.21 0A4.201 4.201 0 0 0 0 4.21v15.58A4.201 4.201 0 0 0 4.21 24h15.58A4.201 4.201 0 0 0 24 19.79v-1.093c-.137.013-.278.02-.422.02-2.577 0-4.027-2.146-4.09-4.832a7.592 7.592 0 0 1 .022-.708c.093-1.186.475-2.241 1.105-3.022a3.885 3.885 0 0 1 1.395-1.1c.468-.237 1.127-.367 1.664-.367h.023c.101 0 .202.004.303.01V4.211A4.201 4.201 0 0 0 19.79 0Zm.198 5.583h4.165l3.588 8.435 3.59-8.435h3.864v.146l-.019.004c-.705.16-1.063.397-1.063 1.254h-.003l.003 10.274c.06.676.424.885 1.063 1.03l.02.004v.145h-4.923v-.145l.019-.005c.639-.144.994-.353 1.054-1.03V7.267l-4.745 11.15h-.261L6.15 7.569v9.445c0 .857.358 1.094 1.063 1.253l.02.004v.147H4.405v-.147l.019-.004c.705-.16 1.065-.397 1.065-1.253V6.987c0-.857-.358-1.094-1.064-1.254l-.018-.004zm19.25 3.668c-1.086.023-1.733 1.323-1.813 3.124H24V9.298a1.378 1.378 0 0 0-.342-.047Zm-1.862 3.632c-.1 1.756.86 3.239 2.204 3.634v-3.634z" />
                </svg>
              </a>
            </div>
            <p className="mt-4 text-sm">
              <a
                href="https://www.translatormax.com"
                className="text-slate-400 hover:text-white transition-colors duration-200"
              >
                www.translatormax.com
              </a>
            </p>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-slate-800 text-center">
          {/*
            Footer keyword anchors — removed on 2026-11-18 (both links).
            Kept in place so they can be restored without rewriting.
            Original intent: keyword anchors for the two highest-impression
            translator pages, plain inline links so this reads as footer
            navigation rather than a promo module.
          <p className="mb-4 text-sm">
            <InstantLink href="/translator/tagalog-bicol-translator" className="hover:text-white transition-colors duration-200">
              Tagalog to Bicol translator
            </InstantLink>
            <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
            <InstantLink href="/translator/arabic-numbers-translator" className="hover:text-white transition-colors duration-200">
              English to Arabic numbers translator
            </InstantLink>
          </p>
          */}
          <p className="text-sm text-slate-400">{`Copyright © ${COPYRIGHT_YEAR} Translator Max`}</p>
          <div className="mt-4">
            <a
              href="https://www.dmca.com/Protection/Status.aspx?ID=91c5c181-a9e7-4baf-b2a9-edba5bda7c14"
              title="DMCA.com Protection Status"
              className="dmca-badge inline-block"
            >
              <img
                src="https://images.dmca.com/Badges/dmca_protected_sml_120l.png?ID=91c5c181-a9e7-4baf-b2a9-edba5bda7c14"
                alt="DMCA.com Protection Status"
                width={121}
                height={24}
                loading="lazy"
                decoding="async"
              />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
