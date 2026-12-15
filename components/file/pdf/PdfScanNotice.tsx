'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import TargetLanguagePicker from '../TargetLanguagePicker';

export interface PdfScanNoticeProps {
  targetLangCode: string;
  onTargetLangChange: (code: string) => void;
  onTranslate: () => void;
  isTranslating?: boolean;
  className?: string;
}

export const PdfScanNotice: React.FC<PdfScanNoticeProps> = ({
  targetLangCode,
  onTargetLangChange,
  onTranslate,
  isTranslating = false,
  className = '',
}) => {
  return (
    <div className={`flex flex-col gap-2.5 p-4 sm:p-5 ${className}`}>
      {/* Amber Banner */}
      <div className="border border-[#eccb92] bg-[#fdf6e9] rounded-[9px] p-3 sm:p-3.5 flex gap-2.5 items-start shadow-2xs">
        <AlertTriangle size={18} className="text-[#b45309] shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <div className="font-bold text-xs sm:text-[12.5px] text-[#b45309]">
            This PDF has no text layer
          </div>
          <div className="text-[11.5px] text-[#b45309] mt-0.5 leading-[1.65]">
            We&apos;ll translate it by rebuilding the pages as a new document. The result keeps the text but not the original page design, images or stamps.
          </div>
        </div>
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
          disabled={isTranslating}
          className="inline-flex items-center justify-center px-4 py-2 bg-[#2f6bff] text-white rounded-lg text-xs font-semibold hover:bg-[#2558d4] disabled:opacity-50 transition-colors shadow-2xs"
        >
          {isTranslating ? 'Translating...' : 'Translate'}
        </button>
      </div>

      <div className="text-[11px] text-[#98a0ae] leading-relaxed">
        Source language is detected while translating — scans have no text to read first.
      </div>
    </div>
  );
};

export default PdfScanNotice;
