'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { Menu, X, Sparkles, Crown, ChevronDown, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import LoginButton from './auth/LoginButton';
import UserProfile from './auth/UserProfile';
import EmailVerificationBanner from './auth/EmailVerificationBanner';
import SubscriptionSuccessBanner from './pricing/SubscriptionSuccessBanner';
import TranslatorMaxIcon from './TranslatorMaxIcon';
import { Badge, Button, DropdownMenu, InstantLink, MenuItem } from './ui';
import { cn } from './ui/cn';

const CommandPalette = dynamic(() => import('./translator/CommandPalette'), { ssr: false });

const FILE_TRANSLATOR_LINKS = [
  { href: '/file/ai-txt-translator', label: 'AI TXT Translator' },
  { href: '/file/ai-markdown-translator', label: 'AI Markdown Translator' },
  { href: '/file/ai-pdf-translator', label: 'AI PDF Translator' },
] as const;

const CONTAINER_CLASS = 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8';

const Navbar: React.FC = () => {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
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

  const navLinkClass = (href: string) => {
    const active = href === '/' ? pathname === '/' : pathname?.startsWith(href);
    return cn(
      'font-medium text-sm transition-colors whitespace-nowrap',
      active ? 'text-indigo-600 font-semibold' : 'text-slate-600 hover:text-slate-900',
    );
  };

  // Single announcement slot: unverified members get the verification reminder.
  const showVerificationBanner = !!user && !isVerifiedUser;

  return (
    <>
      <SubscriptionSuccessBanner />
      {showVerificationBanner && <EmailVerificationBanner />}
      <nav className="bg-white/95 lg:bg-white/90 lg:backdrop-blur-md text-slate-800 border-b border-slate-200/80 sticky top-0 z-40 transition-colors">
        <div className={CONTAINER_CLASS}>
          <div className="flex justify-between items-center gap-3 h-16">
            <div className="flex items-center shrink-0">
              <InstantLink href="/" className="flex items-center space-x-2 shrink-0">
                <TranslatorMaxIcon size={26} className="text-indigo-600 shrink-0" />
                <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
                  Translator Max
                </span>
              </InstantLink>
            </div>

            <div className="hidden lg:flex items-center gap-5">
              <InstantLink href="/translators" className={navLinkClass('/translators')}>
                Translators
              </InstantLink>
              <DropdownMenu
                align="left"
                widthClass="w-56"
                triggerClassName={cn(
                  'gap-1 px-1 py-1.5 font-medium text-sm whitespace-nowrap',
                  pathname?.startsWith('/file')
                    ? 'text-indigo-600 font-semibold'
                    : 'text-slate-600 hover:text-slate-900',
                )}
                trigger={
                  <>
                    Files
                    <ChevronDown size={14} aria-hidden="true" />
                  </>
                }
              >
                {FILE_TRANSLATOR_LINKS.map((item) => (
                  <MenuItem
                    key={item.href}
                    href={item.href}
                    active={pathname?.startsWith(item.href)}
                  >
                    {item.label}
                  </MenuItem>
                ))}
              </DropdownMenu>
              <InstantLink href="/all-languages" className={navLinkClass('/all-languages')}>
                Languages
              </InstantLink>
              <InstantLink href="/create" className={navLinkClass('/create')}>
                Create
              </InstantLink>
              <InstantLink href="/pricing" className={navLinkClass('/pricing')}>
                Pricing
              </InstantLink>
            </div>

            <div className="hidden lg:flex items-center shrink-0 gap-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
                title="Quick search languages & translators (⌘K)"
                aria-label="Quick search languages and translators"
              >
                <Search size={14} aria-hidden="true" />
                <kbd className="rounded bg-white px-1 py-0.5 text-[10px] font-mono text-slate-500 border border-slate-200">
                  ⌘K
                </kbd>
              </button>
              {isPro ? (
                <Badge variant="pro" className="px-2.5 py-1 text-xs" title="Translator Max Pro Member">
                  <Crown size={12} className="text-gold-600 fill-gold-500" aria-hidden="true" />
                  <span>PRO</span>
                </Badge>
              ) : (
                <Button variant="pro" size="md" onClick={openPricingModal}>
                  <Sparkles size={14} className="text-gold-600" aria-hidden="true" />
                  <span>Pro</span>
                </Button>
              )}
              {user ? <UserProfile /> : <LoginButton />}
            </div>

            <div className="lg:hidden flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Quick search"
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <Search size={18} />
              </button>
              {isPro ? (
                <Badge variant="pro" title="Translator Max Pro Member" className="px-2 py-0.5 select-none">
                  <Crown size={12} className="text-gold-600 fill-gold-500" aria-hidden="true" />
                  <span>PRO</span>
                </Badge>
              ) : (
                <button
                  type="button"
                  onClick={openPricingModal}
                  aria-label="Upgrade to Pro"
                  className="inline-flex items-center gap-1 rounded-full border border-gold-300/80 bg-gradient-to-r from-gold-50 to-gold-100 px-2.5 py-1 text-xs font-semibold text-gold-800 shadow-sm transition-all hover:border-gold-400 hover:from-gold-100 hover:to-gold-200 active:scale-95"
                >
                  <Sparkles size={12} className="text-gold-600" aria-hidden="true" />
                  <span>Pro</span>
                </button>
              )}
              <button
                type="button"
                onClick={toggleMenu}
                className="text-slate-600 p-2 rounded-lg hover:bg-slate-100 focus:outline-none"
                aria-label="Toggle navigation menu"
                aria-expanded={isMenuOpen}
              >
                {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200/80 shadow-lg">
            <div className={cn(CONTAINER_CLASS, 'pt-2 pb-3 space-y-1')}>
              <InstantLink
                href="/"
                className="block px-3 py-2 rounded-xl text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                Home
              </InstantLink>
              <InstantLink
                href="/translators"
                className="block px-3 py-2 rounded-xl text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                Translators
              </InstantLink>
              {FILE_TRANSLATOR_LINKS.map((item) => (
                <InstantLink
                  key={item.href}
                  href={item.href}
                  className="block pl-6 pr-3 py-2 rounded-xl text-slate-700 font-medium hover:bg-slate-100"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.label}
                </InstantLink>
              ))}
              <InstantLink
                href="/all-languages"
                className="block px-3 py-2 rounded-xl text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                All Languages
              </InstantLink>
              <InstantLink
                href="/create"
                className="block px-3 py-2 rounded-xl text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                Create
              </InstantLink>
              <InstantLink
                href="/search"
                className="block px-3 py-2 rounded-xl text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                Search
              </InstantLink>
              <InstantLink
                href="/blog"
                className="block px-3 py-2 rounded-xl text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                Blog
              </InstantLink>
              <InstantLink
                href="/pricing"
                className="block px-3 py-2 rounded-xl text-slate-700 font-medium hover:bg-slate-100"
                onClick={() => setIsMenuOpen(false)}
              >
                Pricing
              </InstantLink>

              <div className="px-3 py-3 border-t border-slate-100 space-y-2.5">
                {isPro ? (
                  <div className="flex items-center gap-2 py-1">
                    <Badge variant="pro" className="px-2.5 py-1 text-xs">
                      <Crown size={12} className="text-gold-600 fill-gold-500" aria-hidden="true" />
                      <span>Translator Pro Active</span>
                    </Badge>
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
                    <Sparkles size={15} aria-hidden="true" />
                    <span>Upgrade to Pro ($3.99/mo)</span>
                  </button>
                )}
                {user ? <UserProfile /> : <LoginButton />}
              </div>
            </div>
          </div>
        )}
      </nav>
      {paletteOpen ? (
        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      ) : null}
    </>
  );
};

export default Navbar;
