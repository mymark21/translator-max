'use client';

import React from 'react';
import { X } from 'lucide-react';
import ThumbnailStrip from './ThumbnailStrip';
import TargetLanguagePicker from '../TargetLanguagePicker';
import PdfProgressView from './PdfProgressView';
import PdfPartialErrorView from './PdfPartialErrorView';
import PdfScanNotice from './PdfScanNotice';

export interface PdfSourcePaneProps {
  sourceFileName: string;
  fileSizeFormatted: string;
  sourceLangName: string;
  targetLangCode: string;
  onTargetLangChange: (code: string) => void;
  targetLanguageName: string;
  totalPages: number;
  translatedPages: number;
  currentPage: number;
  onSelectPage: (page: number) => void;
  pageText?: string;
  status: 'idle' | 'reading' | 'ready' | 'translating' | 'partial_error' | 'completed';
  progressPage: number;
  progressPct: number;
  failedPage: number | null;
  scanMode: boolean;
  onTranslate: () => void;
  onCancel: () => void;
  onRetryPage: (page: number) => void;
  onDownloadPartial: () => void;
  onClear: () => void;
  fileMessage?: { type: 'warn' | 'error'; text: string } | null;
  className?: string;
}

export const PdfSourcePane: React.FC<PdfSourcePaneProps> = ({
  sourceFileName,
  fileSizeFormatted,
  sourceLangName,
  targetLangCode,
  onTargetLangChange,
  targetLanguageName,
  totalPages,
  translatedPages,
  currentPage,
  onSelectPage,
  pageText,
  status,
  progressPage,
  progressPct,
  failedPage,
  scanMode,
  onTranslate,
  onCancel,
  onRetryPage,
  onDownloadPartial,
  onClear,
  fileMessage,
  className = '',
}) => {
  const isSameLanguage =
    sourceLangName.toLowerCase() === targetLanguageName.toLowerCase() && !scanMode;

  const translateButtonText =
    totalPages > translatedPages
      ? `Translate ${translatedPages} of ${totalPages} pages`
      : 'Translate';

  const subline = scanMode
    ? `${fileSizeFormatted ? `${fileSizeFormatted} · ` : ''}${totalPages} pages · detected while translating`
    : `${fileSizeFormatted ? `${fileSizeFormatted} · ` : ''}${totalPages} pages · ${sourceLangName} · text layer`;

  return (
    <div className={`flex flex-col gap-2.5 p-3.5 sm:p-4 border-b lg:border-b-0 lg:border-r border-[#e4e7ed] bg-white ${className}`}>
      {/* File Card */}
      <div className="flex items-center gap-2.5 border border-[#e4e7ed] rounded-[9px] p-2 sm:p-2.5 bg-white shadow-2xs">
        <div className="w-[30px] h-[36px] border border-[#cdd3dd] rounded-[4px] grid place-items-center text-[8px] font-bold text-[#98a0ae] bg-[#f7f8fa] shrink-0">
          PDF
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[12.5px] font-semibold text-[#1d2129] truncate" title={sourceFileName}>
            {sourceFileName}
          </div>
          <div className="text-[11px] text-[#98a0ae] mt-0.5 truncate">{subline}</div>
        </div>
        <button
          type="button"
          onClick={onClear}
          title="Remove file"
          className="w-[22px] h-[22px] border border-[#e4e7ed] rounded-[5px] bg-white text-[#98a0ae] hover:text-[#1d2129] hover:border-slate-300 transition-colors grid place-items-center shrink-0"
        >
          <X size={12} />
        </button>
      </div>

      {/* Thumbnails */}
      <ThumbnailStrip
        totalPages={totalPages}
        allowedPages={translatedPages}
        currentPage={currentPage}
        onSelectPage={onSelectPage}
      />

      {/* Messages */}
      {fileMessage && (
        <div
          className={`text-xs px-3 py-1.5 rounded-md ${
            fileMessage.type === 'warn'
              ? 'bg-amber-50 text-amber-800 border border-amber-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {fileMessage.text}
        </div>
      )}

      {/* Four States in Left Column */}
      {status === 'translating' ? (
        <PdfProgressView
          currentPage={progressPage}
          totalPages={translatedPages}
          percentage={progressPct}
          onCancel={onCancel}
        />
      ) : status === 'partial_error' && failedPage ? (
        <PdfPartialErrorView
          failedPage={failedPage}
          readyPagesCount={Math.max(1, translatedPages - 1)}
          totalPages={translatedPages}
          onRetryPage={onRetryPage}
          onDownloadPartial={onDownloadPartial}
        />
      ) : scanMode && status === 'ready' ? (
        <PdfScanNotice
          targetLangCode={targetLangCode}
          onTargetLangChange={onTargetLangChange}
          onTranslate={onTranslate}
        />
      ) : (
        <>
          {/* Source Boxhead */}
          <div className="flex items-center gap-2 text-[11px] tracking-wider uppercase text-[#98a0ae] mt-0.5 font-medium">
            <span>Source</span>
            <div className="flex-1" />
            <span className="text-[#2f6bff] font-semibold normal-case tracking-normal text-[11.5px]">
              Preview page {currentPage}
            </span>
          </div>

          {/* Source Page Preview */}
          <div className="border border-[#e4e7ed] rounded-[8px] bg-white p-3.5 flex flex-col gap-2 min-h-[140px] sm:min-h-[180px] max-h-[300px] overflow-y-auto">
            {pageText && pageText.trim().length > 0 ? (
              <p className="text-xs text-[#313640] leading-relaxed whitespace-pre-wrap">{pageText}</p>
            ) : (
              <div className="flex flex-col gap-2 py-4 justify-center">
                <div className="h-3 rounded-[2px] bg-[#d5dae3] w-[58%]" />
                <div className="h-2 rounded-[2px] bg-[#e8eaef] w-full" />
                <div className="h-2 rounded-[2px] bg-[#e8eaef] w-[84%]" />
                <div className="h-2 rounded-[2px] bg-[#e8eaef] w-full" />
                <div className="h-2 rounded-[2px] bg-[#e8eaef] w-[62%]" />
              </div>
            )}
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <TargetLanguagePicker
              value={targetLangCode}
              onChange={onTargetLangChange}
              label="Translate to"
            />
            <div className="flex-1" />
            <button
              type="button"
              onClick={onTranslate}
              className="inline-flex items-center justify-center px-4 py-2 bg-[#2f6bff] text-white rounded-lg text-xs font-semibold hover:bg-[#2558d4] transition-colors shadow-2xs whitespace-nowrap"
            >
              {translateButtonText}
            </button>
          </div>

          {/* Helper Note */}
          {isSameLanguage ? (
            <div className="text-[11px] text-[#b45309] leading-relaxed">
              Source and target language are both {sourceLangName}.
            </div>
          ) : (
            <div className="text-[11px] text-[#98a0ae] leading-relaxed">
              Uses today&apos;s 10 free pages. Everything after page 10 stays locked.
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default PdfSourcePane;
