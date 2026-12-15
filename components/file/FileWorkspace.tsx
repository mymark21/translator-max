'use client';

import React from 'react';
import Link from 'next/link';
import QuotaChip from './QuotaChip';
import { useSubscription } from '../../contexts/SubscriptionContext';
import PricingModal from '../pricing/PricingModal';
import AdSlot from '../ads/AdSlot';
import { AD_CONFIG } from '../../lib/adConfig';

export interface FileWorkspaceProps {
  format: 'pdf' | 'txt' | 'md';
  title?: string;
  description?: string;
  children: React.ReactNode;
}

export interface FileWorkspaceContextValue {
  hasStickyBar: boolean;
  setHasStickyBar: (active: boolean) => void;
}

export const FileWorkspaceContext = React.createContext<FileWorkspaceContextValue>({
  hasStickyBar: false,
  setHasStickyBar: () => {},
});

export const FileWorkspace: React.FC<FileWorkspaceProps> = ({
  format,
  title = 'AI PDF Translator',
  description = 'Upload a PDF and get a translated copy that keeps its original layout, images and tables.',
  children,
}) => {
  const [hasStickyBar, setHasStickyBar] = React.useState(false);
  const { openPricingModal } = useSubscription();

  const otherFormatLinks = (() => {
    switch (format) {
      case 'pdf':
        return (
          <>
            <Link
              href="/file/ai-txt-translator"
              className="text-[#5c6472] hover:text-[#1d2129] border-b border-dashed border-[#cdd3dd] transition-colors"
            >
              TXT
            </Link>
            {' · '}
            <Link
              href="/file/ai-markdown-translator"
              className="text-[#5c6472] hover:text-[#1d2129] border-b border-dashed border-[#cdd3dd] transition-colors"
            >
              Markdown
            </Link>
          </>
        );
      case 'txt':
        return (
          <>
            <Link
              href="/file/ai-markdown-translator"
              className="text-[#5c6472] hover:text-[#1d2129] border-b border-dashed border-[#cdd3dd] transition-colors"
            >
              Markdown
            </Link>
            {' · '}
            <Link
              href="/file/ai-pdf-translator"
              className="text-[#5c6472] hover:text-[#1d2129] border-b border-dashed border-[#cdd3dd] transition-colors"
            >
              PDF
            </Link>
          </>
        );
      case 'md':
        return (
          <>
            <Link
              href="/file/ai-txt-translator"
              className="text-[#5c6472] hover:text-[#1d2129] border-b border-dashed border-[#cdd3dd] transition-colors"
            >
              TXT
            </Link>
            {' · '}
            <Link
              href="/file/ai-pdf-translator"
              className="text-[#5c6472] hover:text-[#1d2129] border-b border-dashed border-[#cdd3dd] transition-colors"
            >
              PDF
            </Link>
          </>
        );
    }
  })();

  return (
    <FileWorkspaceContext.Provider value={{ hasStickyBar, setHasStickyBar }}>
      <div className={`min-h-screen bg-[#eef0f4] py-6 sm:py-8 px-3 sm:px-6 font-sans text-[#1d2129] ${hasStickyBar ? 'pb-20 sm:pb-8' : ''}`}>
        <div className="max-w-[1240px] mx-auto">
          <div className="bg-white border border-[#cdd3dd] rounded-xl overflow-hidden shadow-xs">
            {/* Top Nav Row */}
            <header className="flex items-center gap-4 sm:gap-5 px-4 py-3 border-b border-[#e4e7ed]">
              <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-[#1d2129] text-sm shrink-0">
                <span className="w-[18px] h-[18px] rounded-[5px] bg-[#2f6bff] shrink-0" />
                <span>TranslatorMax</span>
              </Link>

              <nav className="hidden md:flex items-center gap-4 text-[12.5px] text-[#5c6472]">
                <Link href="/" className="hover:text-[#1d2129] transition-colors">
                  Translate
                </Link>
                <Link href="/translators" className="hover:text-[#1d2129] transition-colors">
                  Tools
                </Link>
                <Link href="/pricing" className="hover:text-[#1d2129] transition-colors">
                  Pricing
                </Link>
              </nav>

              <div className="flex-1" />

              <div className="flex items-center gap-2">
                <QuotaChip format={format} />
                <button
                  type="button"
                  onClick={openPricingModal}
                  className="hidden sm:inline-flex items-center justify-center px-2.5 py-1 text-[11.5px] font-semibold text-white bg-[#2f6bff] rounded-full hover:bg-[#2558d4] transition-colors shadow-2xs"
                >
                  Upgrade
                </button>
              </div>
            </header>

            {/* Page Identity Header */}
            <div className="px-4 sm:px-5 pt-4 pb-2">
              <h1 className="text-base sm:text-[17px] font-bold text-[#1d2129] tracking-tight">{title}</h1>
              <p className="text-xs text-[#98a0ae] mt-1 max-w-2xl">{description}</p>
            </div>

            {/* Main Content (Cols) */}
            <main className="border-t border-[#e4e7ed]">{children}</main>

            {/* Footer */}
            <footer className="flex items-center gap-3 px-4 py-2.5 border-t border-[#e4e7ed] bg-[#fbfbfc] text-[11.5px] text-[#98a0ae]">
              <span>Files are deleted within 1 hour</span>
              <div className="flex-1" />
              <span>
                <span className="hidden sm:inline">Other formats: </span>
                {otherFormatLinks}
              </span>
            </footer>
          </div>
          {/* Equal-height safe space for mobile sticky bar when active */}
          {hasStickyBar && <div className="sm:hidden h-[54px] w-full shrink-0" aria-hidden="true" />}
          <AdSlot
            slot={AD_CONFIG.SLOTS.FILE_AFTER_WORKSPACE}
            format="horizontal"
            minHeight={100}
            className="mt-6"
          />
        </div>
        <PricingModal />
      </div>
    </FileWorkspaceContext.Provider>
  );
};

export default FileWorkspace;
