'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Sparkles, Crown, ChevronDown, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import LoginButton from './auth/LoginButton';
import UserProfile from './auth/UserProfile';
import EmailVerificationBanner from './auth/EmailVerificationBanner';
import SubscriptionSuccessBanner from './pricing/SubscriptionSuccessBanner';
import TranslatorMaxIcon from './TranslatorMaxIcon';
import CommandPalette from './translator/CommandPalette';

const Navbar: React.FC = () => {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isFilesMenuOpen, setIsFilesMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const filesMenuRef = useRef<HTMLDivElement>(null);
  const { user, isVerifiedUser } = useAuth();
  const { isPro, openPricingModal } = useSubscription();

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  useEffect(() => {
    const handleGlobalShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', handleGlobalShortcut);
    return () => document.removeEventListener('keydown', handleGlobalShortcut);
  }, []);

  useEffect(() => {
    if (!isFilesMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (filesMenuRef.current && !filesMenuRef.current.contains(event.target as Node)) {
        setIsFilesMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFilesMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFilesMenuOpen]);

  // /file routes use FileWorkspace's dedicated brand header
  if (pathname?.startsWith('/file')) {
    return null;
  }

  const navLinkClass = (href: string) => {
    const active = href === '/' ? pathname === '/' : pathname?.startsWith(href);
    return `font-medium text-sm transition-colors whitespace-nowrap ${
      active ? 'text-indigo-600 font-semibold' : 'text-slate-600 hover:text-slate-900'
    }`;
  };

  // Single announcement slot: unverified members get the verification reminder;
  // everyone else gets the lightweight promo strip.
  const showVerificationBanner = !!user && !isVerifiedUser;

  return (
    <>
      <SubscriptionSuccessBanner />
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

            <div className="hidden lg:flex items-center space-x-5 xl:space-x-6 shrink-0">
              <Link href="/" className={navLinkClass('/')}>
                Home
              </Link>
              <Link href="/translators" className={navLinkClass('/translators')}>
                All Translators
              </Link>
              <div className="relative" ref={filesMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsFilesMenuOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={isFilesMenuOpen}
                  className="flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors whitespace-nowrap"
                >
                  AI File Translators
                  <ChevronDown size={14} />
                </button>
                {isFilesMenuOpen && (
                  <div
                    role="menu"
                    className="absolute top-full left-0 mt-2 w-56 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50"
                  >
                    <Link
                      href="/file/ai-txt-translator"
                      role="menuitem"
                      className="block px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      onClick={() => setIsFilesMenuOpen(false)}
                    >
                      AI TXT Translator
                    </Link>
                    <Link
                      href="/file/ai-markdown-translator"
                      role="menuitem"
                      className="block px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      onClick={() => setIsFilesMenuOpen(false)}
                    >
                      AI Markdown Translator
                    </Link>
                    <Link
                      href="/file/ai-pdf-translator"
                      role="menuitem"
                      className="block px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      onClick={() => setIsFilesMenuOpen(false)}
                    >
                      AI PDF Translator
                    </Link>
                  </div>
                )}
              </div>
              <Link href="/all-languages" className={navLinkClass('/all-languages')}>
                All Languages
              </Link>
              <Link href="/create" className={`${navLinkClass('/create')} relative`}>
                Create Your Own
                <span className="absolute -top-2 -right-6 px-1.5 py-0.5 text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200/70 rounded-full uppercase leading-none">new</span>
              </Link>
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 transition-colors whitespace-nowrap"
                title="Quick search languages & translators (⌘K)"
              >
                <Search size={13} />
                <span>Search</span>
                <kbd className="rounded bg-white px-1 py-0.5 text-[10px] font-mono text-slate-400 border border-slate-200">⌘K</kbd>
              </button>
              <Link href="/blog" className={navLinkClass('/blog')}>
                Blog
              </Link>
              <Link href="/pricing" className={`${navLinkClass('/pricing')} relative`}>
                Pricing
                <span className="absolute -top-4 right-0 px-1.5 py-0.5 text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70 rounded-full uppercase leading-none">No Ads</span>
              </Link>
            </div>

            <div className="hidden lg:flex items-center ml-4 shrink-0 gap-3">
              {isPro ? (
                <span
                  className="pro-gold-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold shadow-2xs"
                  title="Translator Max Pro Member"
                >
                  <Crown size={12} className="text-gold-600 fill-gold-500" />
                  <span>PRO</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={openPricingModal}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gold-300/80 bg-gradient-to-r from-gold-50 to-gold-100 px-3.5 py-1.5 text-xs font-semibold text-gold-800 shadow-2xs transition-all hover:border-gold-400 hover:from-gold-100 hover:to-gold-200 active:scale-[0.98]"
                >
                  <Sparkles size={13} className="text-gold-600" />
                  <span>Go Pro</span>
                </button>
              )}
              {user ? <UserProfile /> : <LoginButton />}
            </div>

            <div className="lg:hidden flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Quick search"
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              >
                <Search size={18} />
              </button>
              {isPro ? (
                <span
                  className="pro-gold-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold shadow-2xs select-none"
                  title="Translator Max Pro Member"
                >
                  <Crown size={12} className="text-gold-600 fill-gold-500" />
                  <span>PRO</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={openPricingModal}
                  aria-label="Upgrade to Pro"
                  className="inline-flex items-center gap-1 rounded-full border border-gold-300/80 bg-gradient-to-r from-gold-50 to-gold-100 px-2.5 py-1 text-xs font-semibold text-gold-800 shadow-2xs transition-all hover:border-gold-400 hover:from-gold-100 hover:to-gold-200 active:scale-95"
                >
                  <Sparkles size={12} className="text-gold-600" />
                  <span>Pro</span>
                </button>
              )}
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
                href="/file/ai-txt-translator"
                className="block pl-6 pr-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                AI TXT Translator
              </Link>
              <Link
                href="/file/ai-markdown-translator"
                className="block pl-6 pr-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                AI Markdown Translator
              </Link>
              <Link
                href="/file/ai-pdf-translator"
                className="block pl-6 pr-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                AI PDF Translator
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
              <Link
                href="/pricing"
                className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                <span>Pricing</span>
                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70 rounded-full uppercase leading-none">No Ads</span>
              </Link>

              <div className="px-3 py-3 border-t border-slate-100 space-y-2.5">
                {isPro ? (
                  <div className="flex items-center gap-2 py-1">
                    <span className="pro-gold-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold">
                      <Crown size={12} className="text-gold-600 fill-gold-500" />
                      <span>Translator Pro Active</span>
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      openPricingModal();
                      setIsMenuOpen(false);
                    }}
                    className="pro-gold-cta w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition hover:brightness-105"
                  >
                    <Sparkles size={15} />
                    <span>Upgrade to Pro ($3.99/mo)</span>
                  </button>
                )}
                {user ? <UserProfile /> : <LoginButton />}
              </div>
            </div>
          </div>
        )}
      </nav>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
};

export default Navbar;
