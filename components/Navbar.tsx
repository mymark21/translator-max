'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import LoginButton from './auth/LoginButton';
import UserProfile from './auth/UserProfile';
import EmailVerificationBanner from './auth/EmailVerificationBanner';
import TranslatorMaxIcon from './TranslatorMaxIcon';

const Navbar: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, isVerifiedUser } = useAuth();
  const { isPro, openPricingModal } = useSubscription();

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  // Single announcement slot: unverified members get the verification reminder;
  // everyone else gets the lightweight promo strip.
  const showVerificationBanner = !!user && !isVerifiedUser;

  return (
    <>
      {showVerificationBanner ? (
        <EmailVerificationBanner />
      ) : (
        <div className="border-b border-slate-200/80 bg-slate-50 text-slate-600 text-xs py-1.5">
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <a href="/create" className="transition-colors hover:text-blue-600 hover:underline">
              Create your own AI translator now — it&apos;s free and takes seconds!
            </a>
          </div>
        </div>
      )}
      <nav className="bg-white/90 backdrop-blur-md text-slate-800 border-b border-slate-200/80 sticky top-0 z-40 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center shrink-0">
              <Link href="/" className="flex items-center space-x-2 shrink-0">
                <TranslatorMaxIcon size={28} className="text-blue-600 shrink-0" />
                <span className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap">Translator Max</span>
              </Link>
            </div>

            <div className="hidden lg:flex items-center space-x-6 xl:space-x-7 shrink-0">
              <Link href="/" className="text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors whitespace-nowrap">
                Home
              </Link>
              <Link href="/translators" className="text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors whitespace-nowrap">
                All Translators
              </Link>
              <Link href="/all-languages" className="text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors whitespace-nowrap">
                All Languages
              </Link>
              <Link href="/create" className="text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors relative whitespace-nowrap">
                Create Your Own
                <span className="absolute -top-2 -right-6 px-1.5 py-0.5 text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200/70 rounded-full uppercase leading-none">new</span>
              </Link>
              <Link href="/search" className="text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors whitespace-nowrap">
                Search
              </Link>
              <Link href="/blog" className="text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors whitespace-nowrap">
                Blog
              </Link>
            </div>

            <div className="hidden lg:flex items-center ml-4 shrink-0 gap-3">
              {isPro ? (
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-300 to-yellow-400 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-950 shadow-sm ring-1 ring-amber-300/70"
                  title="Translator Pro member"
                >
                  <Sparkles size={12} />
                  PRO
                </span>
              ) : (
                <button
                  onClick={openPricingModal}
                  className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700"
                >
                  ⚡ Go Pro
                </button>
              )}
              {user ? <UserProfile /> : <LoginButton />}
            </div>

            <div className="lg:hidden flex items-center">
              <button
                onClick={toggleMenu}
                className="text-slate-600 p-2 rounded-lg hover:bg-slate-100 focus:outline-none"
                aria-label="Toggle navigation menu"
              >
                {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200/80 shadow-lg">
            <div className="px-3 pt-2 pb-3 space-y-1 sm:px-4">
              <Link
                href="/"
                className="block px-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                href="/translators"
                className="block px-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                All Translators
              </Link>
              <Link
                href="/all-languages"
                className="block px-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                All Languages
              </Link>
              <Link
                href="/create"
                className="block px-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                Create Your Own
                <span className="ml-1.5 px-1.5 py-0.5 text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200/70 rounded-full uppercase leading-none align-top inline-block">new</span>
              </Link>
              <Link
                href="/search"
                className="block px-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                Search
              </Link>
              <Link
                href="/blog"
                className="block px-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                Blog
              </Link>

              <div className="px-3 py-2 border-t border-slate-100 space-y-2">
                {isPro ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-300 to-yellow-400 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-950 shadow-sm ring-1 ring-amber-300/70">
                    <Sparkles size={12} />
                    PRO
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      openPricingModal();
                      setIsMenuOpen(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700"
                  >
                    ⚡ Go Pro
                  </button>
                )}
                {user ? <UserProfile /> : <LoginButton />}
              </div>
            </div>
          </div>
        )}
      </nav>
    </>
  );
};

export default Navbar;
