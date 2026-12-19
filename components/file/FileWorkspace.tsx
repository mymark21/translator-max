'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import QuotaChip from './QuotaChip';
import AdSlot from '../ads/AdSlot';
import { AD_CONFIG, AD_SIZES } from '../../lib/adConfig';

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

  const otherFormatLinks = (() => {
    switch (format) {
      case 'pdf':
        return (
          <>
            <Link
              href="/file/ai-txt-translator"
              className="text-slate-600 hover:text-slate-900 border-b border-dashed border-slate-300 transition-colors"
            >
              TXT
            </Link>
            {' · '}
            <Link
              href="/file/ai-markdown-translator"
              className="text-slate-600 hover:text-slate-900 border-b border-dashed border-slate-300 transition-colors"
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
              className="text-slate-600 hover:text-slate-900 border-b border-dashed border-slate-300 transition-colors"
            >
              Markdown
            </Link>
            {' · '}
            <Link
              href="/file/ai-pdf-translator"
              className="text-slate-600 hover:text-slate-900 border-b border-dashed border-slate-300 transition-colors"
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
              className="text-slate-600 hover:text-slate-900 border-b border-dashed border-slate-300 transition-colors"
            >
              TXT
            </Link>
            {' · '}
            <Link
              href="/file/ai-pdf-translator"
              className="text-slate-600 hover:text-slate-900 border-b border-dashed border-slate-300 transition-colors"
            >
              PDF
            </Link>
          </>
        );
    }
  })();

  return (
    <FileWorkspaceContext.Provider value={{ hasStickyBar, setHasStickyBar }}>
      <div className={`bg-slate-50 pt-4 sm:pt-7 pb-12 sm:pb-16 ${hasStickyBar ? 'pb-24 sm:pb-16' : ''}`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
            <Link
              href="/"
              className="inline-flex items-center text-xs sm:text-sm text-slate-500 hover:text-slate-800 transition-colors"
            >
              <ArrowLeft size={16} className="mr-1.5" />
              Back to Home
            </Link>
            <div className="shrink-0">
              <QuotaChip format={format} />
            </div>
          </div>

          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 tracking-tight leading-snug mb-1.5">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl line-clamp-2 sm:line-clamp-none mb-3 sm:mb-4">
            {description}
          </p>

          <AdSlot
            slot={AD_CONFIG.SLOTS.TRANSLATOR_BEFORE_TOOL}
            sizes={AD_SIZES.TOP_STRIP}
            className="mb-5 sm:mb-6"
          />

          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm">
            {/* Workspace Columns */}
            <div>{children}</div>

            {/* Workspace Status Bar */}
            <div className="flex items-center gap-3 px-4 py-2.5 border-t border-slate-200/80 bg-slate-50/70 text-xs text-slate-500">
              <span>Files are deleted within 1 hour</span>
              <div className="flex-1" />
              <span>
                <span className="hidden sm:inline">Other formats: </span>
                {otherFormatLinks}
              </span>
            </div>
          </div>

          {/* Equal-height safe space for mobile sticky bar when active */}
          {hasStickyBar && <div className="sm:hidden h-[54px] w-full shrink-0" aria-hidden="true" />}
        </div>
      </div>
    </FileWorkspaceContext.Provider>
  );
};

export default FileWorkspace;
