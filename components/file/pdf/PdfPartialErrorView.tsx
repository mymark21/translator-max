'use client';

import React from 'react';
import { useOptionalTranslatorI18n } from '../../translator/TranslatorI18nProvider';

export interface PdfPartialErrorViewProps {
  failedPage: number;
  readyPagesCount: number;
  totalPages: number;
  onRetryPage: (page: number) => void;
  onDownloadPartial: () => void;
  className?: string;
}

export const PdfPartialErrorView: React.FC<PdfPartialErrorViewProps> = ({
  failedPage,
  readyPagesCount,
  totalPages,
  onRetryPage,
  onDownloadPartial,
  className = '',
}) => {
  const i18n = useOptionalTranslatorI18n();
  const tVal = i18n?.t?.('fileWorkspace.partialError.retryRefillNote');
  const refillNote =
    tVal && tVal !== 'fileWorkspace.partialError.retryRefillNote'
      ? tVal
      : 'Retrying only refills this page — it does not use another free page.';
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className={`flex flex-col gap-2.5 p-4 sm:p-5 ${className}`}>
      {/* Error Card */}
      <div className="border border-[#f0c6c6] bg-[#fdf4f4] rounded-[9px] p-3.5 shadow-2xs">
        <div className="font-bold text-[12.5px] text-[#9a2c2c]">
          Page {failedPage} could not be translated
        </div>
        <div className="text-[11.5px] text-[#8a4a4a] mt-1 leading-[1.65]">
          The other {readyPagesCount} pages are ready. Retrying page {failedPage} does not use another free translation.
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-2.5">
          <button
            type="button"
            onClick={() => onRetryPage(failedPage)}
            className="inline-flex items-center justify-center border border-[#cdd3dd] bg-white rounded-lg px-3 py-1.5 text-xs font-semibold text-[#1d2129] hover:bg-slate-50 transition-colors shadow-2xs"
          >
            Retry page {failedPage}
          </button>
          <button
            type="button"
            onClick={onDownloadPartial}
            className="inline-flex items-center justify-center border border-transparent rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#8a4a4a] hover:bg-white/60 transition-colors"
          >
            Download {readyPagesCount}-page PDF
          </button>
        </div>
      </div>

      {/* Page pills row */}
      <div className="flex gap-1.5 overflow-x-auto py-0.5">
        {pages.map((p) => {
          const isFailed = p === failedPage;
          const isDone = p !== failedPage && p <= totalPages;
          return (
            <span
              key={p}
              className={`flex-1 min-w-[28px] h-[26px] border rounded-[5px] grid place-items-center text-[10px] select-none ${
                isFailed
                  ? 'bg-[#fdf4f4] border-[#f0c6c6] text-[#9a2c2c] font-bold ring-1 ring-[#f0c6c6]'
                  : isDone
                  ? 'bg-[#eef7f4] border-[#bfe0d6] text-[#0f766e]'
                  : 'bg-white border-[#e4e7ed] text-[#98a0ae]'
              }`}
            >
              {p}
            </span>
          );
        })}
      </div>

      <div className="text-[11px] text-[#98a0ae] leading-relaxed">
        {refillNote}
      </div>
    </div>
  );
};

export default PdfPartialErrorView;
