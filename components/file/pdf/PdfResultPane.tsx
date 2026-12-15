'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Download, Check } from 'lucide-react';
import LockedTeaser from './LockedTeaser';
import { useOptionalTranslatorI18n } from '../../translator/TranslatorI18nProvider';

export interface PdfResultPaneProps {
  targetLanguageName: string;
  viewMode: 'translated' | 'original';
  onViewModeChange: (mode: 'translated' | 'original') => void;
  currentPage: number;
  totalPages: number;
  translatedPages: number;
  displayText?: string;
  scanMode?: boolean;
  isExporting?: boolean;
  hasResult?: boolean;
  status?: 'idle' | 'reading' | 'ready' | 'translating' | 'partial_error' | 'completed';
  failedPage?: number | null;
  onSelectPage?: (page: number) => void;
  onCopy: () => boolean;
  onDownload: (format: 'pdf' | 'txt' | 'md') => void;
  className?: string;
}

export const PdfResultPane: React.FC<PdfResultPaneProps> = ({
  targetLanguageName,
  viewMode,
  onViewModeChange,
  currentPage,
  totalPages,
  translatedPages,
  displayText,
  scanMode = false,
  isExporting = false,
  hasResult = false,
  status,
  failedPage,
  onSelectPage,
  onCopy,
  onDownload,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const i18n = useOptionalTranslatorI18n();
  const noPreviewText =
    i18n?.t('fileWorkspace.result.noPagePreview') ??
    "Page preview isn't available for layout-preserved PDFs. Download the PDF to view the translation.";
  const lockedPagesCount = Math.max(0, totalPages - translatedPages);

  const isPartialError = status === 'partial_error' && failedPage != null;
  const missingCount = isPartialError ? 1 : 0;
  const attemptedPages = translatedPages > 0 ? translatedPages : totalPages;
  const readyPagesCount = isPartialError ? Math.max(1, attemptedPages - missingCount) : attemptedPages;

  const statusLabel = isPartialError
    ? (missingCount === 1 ? '1 page missing' : `${missingCount} pages missing`)
    : scanMode
    ? 'Rebuilt layout'
    : 'Layout preserved';

  const downloadButtonLabel = isPartialError
    ? `Download ${readyPagesCount}-page PDF`
    : 'Download PDF';

  const handleCopyClick = () => {
    const ok = onCopy();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [dropdownOpen]);

  if (!hasResult) {
    return (
      <div
        className={`flex flex-col items-center justify-center min-h-[300px] sm:min-h-[380px] lg:min-h-[420px] p-6 bg-[#fcfcfd] text-center ${className}`}
      >
        <p className="text-xs sm:text-[13px] text-[#98a0ae] font-normal leading-relaxed">
          Your translated PDF will appear here
        </p>
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-2.5 p-3.5 sm:p-4 bg-[#fcfcfd] ${className}`}>
      {/* Boxhead */}
      <div className="flex items-center gap-2 text-[11px] tracking-wider text-[#98a0ae] font-medium">
        <span>Result · {targetLanguageName}</span>
        <div className="flex-1" />
        <span className={`inline-flex items-center gap-1.5 text-[11.5px] normal-case tracking-normal ${
          isPartialError ? 'text-[#b45309] font-medium' : 'text-[#5c6472]'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${
            isPartialError ? 'bg-[#d97706]' : 'bg-[#0f766e]'
          }`} />
          <span>{statusLabel}</span>
        </span>
      </div>

      {/* Desktop Controls Row */}
      <div className="hidden sm:flex items-center gap-3">
        {/* Segmented Control */}
        <div className="inline-flex border border-[#cdd3dd] rounded-lg overflow-hidden bg-white shadow-2xs">
          <button
            type="button"
            onClick={() => onViewModeChange('translated')}
            className={`px-2.5 py-1 text-[11.5px] transition-colors ${
              viewMode === 'translated'
                ? 'bg-[#f4f5f8] text-[#1d2129] font-semibold'
                : 'bg-white text-[#5c6472] hover:bg-slate-50'
            }`}
          >
            Translated
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('original')}
            className={`px-2.5 py-1 text-[11.5px] border-l border-[#cdd3dd] transition-colors ${
              viewMode === 'original'
                ? 'bg-[#f4f5f8] text-[#1d2129] font-semibold'
                : 'bg-white text-[#5c6472] hover:bg-slate-50'
            }`}
          >
            Original
          </button>
        </div>

        {/* Copy text link */}
        <button
          type="button"
          onClick={handleCopyClick}
          className="text-[#2f6bff] font-semibold text-[11.5px] hover:underline cursor-pointer inline-flex items-center gap-1"
        >
          {copied ? (
            <>
              <Check size={12} className="text-green-600" />
              <span className="text-green-600">Copied!</span>
            </>
          ) : (
            'Copy text'
          )}
        </button>

        <div className="flex-1" />

        {/* Split download button */}
        <div className="relative inline-flex rounded-lg overflow-hidden border border-[#2f6bff] bg-[#2f6bff] shadow-2xs" ref={dropdownRef}>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => onDownload('pdf')}
            className="px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2558d4] transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <Download size={13} />
            <span>{downloadButtonLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="px-2 py-1.5 text-xs font-semibold text-white border-l border-white/30 hover:bg-[#2558d4] transition-colors"
            aria-label="More download options"
          >
            <ChevronDown size={13} />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-[#cdd3dd] rounded-lg shadow-lg py-1 z-30">
              <button
                type="button"
                onClick={() => {
                  onDownload('pdf');
                  setDropdownOpen(false);
                }}
                className="w-full px-3 py-1.5 text-xs text-left text-[#1d2129] hover:bg-[#eef3ff] hover:text-[#2f6bff] transition-colors"
              >
                {isPartialError ? `Download ${readyPagesCount}-page PDF (.pdf)` : 'Download PDF (.pdf)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDownload('txt');
                  setDropdownOpen(false);
                }}
                className="w-full px-3 py-1.5 text-xs text-left text-[#1d2129] hover:bg-[#eef3ff] hover:text-[#2f6bff] transition-colors"
              >
                Download Text (.txt)
              </button>
              <button
                type="button"
                onClick={() => {
                  onDownload('md');
                  setDropdownOpen(false);
                }}
                className="w-full px-3 py-1.5 text-xs text-left text-[#1d2129] hover:bg-[#eef3ff] hover:text-[#2f6bff] transition-colors"
              >
                Download Markdown (.md)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Page indicator & selector */}
      {totalPages > 0 && (
        <div className="flex flex-col gap-1.5 py-0.5">
          <div className="text-[10.5px] text-[#98a0ae] tracking-wider uppercase text-center flex items-center justify-center gap-1.5">
            <span>Page {currentPage} of {totalPages}</span>
            {isPartialError && currentPage === failedPage && (
              <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-[#fff8eb] text-[#b45309] border border-[#fde68a] normal-case tracking-normal">
                Missing
              </span>
            )}
          </div>
          {isPartialError && attemptedPages > 1 && (
            <div className="flex gap-1 overflow-x-auto py-0.5 justify-center">
              {Array.from({ length: attemptedPages }, (_, i) => i + 1).map((p) => {
                const isFailed = p === failedPage;
                const isActive = p === currentPage;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onSelectPage?.(p)}
                    className={`min-w-[26px] h-[22px] px-1 border rounded text-[10px] font-medium transition-colors flex items-center justify-center gap-1 ${
                      isFailed
                        ? isActive
                          ? 'bg-[#fef3c7] border-[#d97706] text-[#b45309] font-bold ring-1 ring-[#d97706]'
                          : 'bg-[#fffbeb] border-[#fde68a] text-[#b45309] font-semibold'
                        : isActive
                        ? 'bg-[#eef3ff] border-[#2f6bff] text-[#1b4ed8] font-bold'
                        : 'bg-white border-[#e4e7ed] text-[#5c6472] hover:bg-slate-50'
                    }`}
                    title={isFailed ? `Page ${p} (Missing)` : `Page ${p}`}
                  >
                    <span>{p}</span>
                    {isFailed && <span className="text-[8px] font-bold uppercase tracking-wider">Missing</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Page Content / Skeleton */}
      <div className="border border-[#e4e7ed] rounded-[8px] bg-white p-3.5 flex flex-col gap-2 min-h-[140px] sm:min-h-[180px] max-h-[300px] overflow-y-auto">
        {isPartialError && currentPage === failedPage ? (
          <div className="flex flex-col items-center justify-center py-6 px-4 text-center my-auto">
            <div className="w-8 h-8 rounded-full bg-[#fef3c7] text-[#b45309] font-bold flex items-center justify-center text-sm mb-2 border border-[#fde68a]">
              !
            </div>
            <p className="text-xs font-semibold text-[#92400e]">Page {currentPage} could not be translated</p>
            <p className="text-[11.5px] text-[#b45309] mt-1 max-w-[320px] leading-relaxed">
              This page is missing from the translation. You can retry it from the left pane or download the {readyPagesCount}-page PDF.
            </p>
          </div>
        ) : displayText && displayText.trim().length > 0 ? (
          <p className="text-xs text-[#2c313c] leading-relaxed whitespace-pre-wrap">{displayText}</p>
        ) : viewMode === 'translated' ? (
          <div className="flex flex-col items-center justify-center py-6 px-4 text-center my-auto">
            <p className="text-xs text-[#5c6472] max-w-[340px] leading-relaxed">
              {noPreviewText}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 py-4 justify-center">
            <div className="h-3 rounded-[2px] bg-[#d5dae3] w-[58%]" />
            <div className="h-2 rounded-[2px] bg-[#e8eaef] w-full" />
            <div className="h-2 rounded-[2px] bg-[#e8eaef] w-[84%]" />
            <div className="h-2 rounded-[2px] bg-[#e8eaef] w-full" />
            <div className="h-2 rounded-[2px] bg-[#e8eaef] w-[62%]" />
            <div className="border-t border-[#e4e7ed] mt-2 pt-2">
              <div className="h-2 rounded-[2px] bg-[#e8eaef] w-[72%] mb-1.5" />
              <div className="h-2 rounded-[2px] bg-[#e8eaef] w-[84%]" />
            </div>
          </div>
        )}
      </div>

      {/* Frosted locked teaser if total pages > translated pages */}
      {lockedPagesCount > 0 && <LockedTeaser lockedCount={lockedPagesCount} />}

      {/* Mobile Sticky Bar (390px) */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[#e4e7ed] p-3 flex items-center gap-2 shadow-[0_-2px_10px_rgba(20,30,50,.08)] z-30">
        <div className="inline-flex border border-[#cdd3dd] rounded-lg overflow-hidden bg-white shadow-2xs">
          <button
            type="button"
            onClick={() => onViewModeChange('translated')}
            className={`px-2 py-1 text-[11px] ${
              viewMode === 'translated' ? 'bg-[#f4f5f8] text-[#1d2129] font-bold' : 'text-[#5c6472]'
            }`}
          >
            Translated
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('original')}
            className={`px-2 py-1 text-[11px] border-l border-[#cdd3dd] ${
              viewMode === 'original' ? 'bg-[#f4f5f8] text-[#1d2129] font-bold' : 'text-[#5c6472]'
            }`}
          >
            Original
          </button>
        </div>

        <div className="flex-1" />

        <div className="relative inline-flex rounded-lg border border-[#2f6bff] bg-[#2f6bff] shadow-2xs">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => onDownload('pdf')}
            className="px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-[#2558d4] transition-colors disabled:opacity-50 inline-flex items-center gap-1"
          >
            <Download size={12} />
            <span>{downloadButtonLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="px-1.5 py-1 text-white border-l border-white/30 hover:bg-[#2558d4] transition-colors"
            aria-label="More download options"
          >
            <ChevronDown size={12} />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 bottom-full mb-1 w-44 bg-white border border-[#cdd3dd] rounded-lg shadow-lg py-1 z-30">
              <button
                type="button"
                onClick={() => {
                  onDownload('pdf');
                  setDropdownOpen(false);
                }}
                className="w-full px-3 py-1.5 text-xs text-left text-[#1d2129] hover:bg-[#eef3ff] hover:text-[#2f6bff] transition-colors"
              >
                {isPartialError ? `Download ${readyPagesCount}-page PDF (.pdf)` : 'Download PDF (.pdf)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDownload('txt');
                  setDropdownOpen(false);
                }}
                className="w-full px-3 py-1.5 text-xs text-left text-[#1d2129] hover:bg-[#eef3ff] hover:text-[#2f6bff] transition-colors"
              >
                Download Text (.txt)
              </button>
              <button
                type="button"
                onClick={() => {
                  onDownload('md');
                  setDropdownOpen(false);
                }}
                className="w-full px-3 py-1.5 text-xs text-left text-[#1d2129] hover:bg-[#eef3ff] hover:text-[#2f6bff] transition-colors"
              >
                Download Markdown (.md)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PdfResultPane;
