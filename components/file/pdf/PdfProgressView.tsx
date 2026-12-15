'use client';

import React from 'react';

export interface PdfProgressViewProps {
  currentPage: number;
  totalPages: number;
  percentage: number;
  estimatedSecondsLeft?: number;
  onCancel: () => void;
  className?: string;
}

export const PdfProgressView: React.FC<PdfProgressViewProps> = ({
  currentPage,
  totalPages,
  percentage,
  estimatedSecondsLeft = 40,
  onCancel,
  className = '',
}) => {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const clampedPct = Math.min(100, Math.max(0, percentage));

  return (
    <div className={`flex flex-col gap-2.5 p-4 sm:p-5 ${className}`}>
      {/* Progress Box */}
      <div className="border border-[#e4e7ed] rounded-[9px] p-3.5 bg-white shadow-2xs">
        <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#1d2129]">
          <span>
            Translating page {currentPage} of {totalPages}
          </span>
          <span className="ml-auto text-[#98a0ae] tabular-nums font-normal">{clampedPct}%</span>
        </div>

        {/* Track bar */}
        <div className="h-1.5 rounded-full bg-[#e8eaef] overflow-hidden mt-2.5">
          <div
            className="h-full bg-[#2f6bff] rounded-full transition-all duration-300 ease-out"
            style={{ width: `${clampedPct}%` }}
          />
        </div>

        {/* Page pills row */}
        <div className="flex gap-1.5 mt-2.5 overflow-x-auto py-0.5">
          {pages.map((p) => {
            const isDone = p < currentPage;
            const isNow = p === currentPage;
            return (
              <span
                key={p}
                className={`flex-1 min-w-[28px] h-[26px] border rounded-[5px] grid place-items-center text-[10px] select-none transition-colors ${
                  isDone
                    ? 'bg-[#eef7f4] border-[#bfe0d6] text-[#0f766e]'
                    : isNow
                    ? 'bg-[#eef3ff] border-[#c9d8ff] text-[#1b4ed8] font-bold ring-1 ring-[#c9d8ff]'
                    : 'bg-white border-[#e4e7ed] text-[#98a0ae]'
                }`}
              >
                {p}
              </span>
            );
          })}
        </div>
      </div>

      <div className="text-[11px] text-[#98a0ae] leading-relaxed">
        About {estimatedSecondsLeft} seconds left. You can switch tabs — keep this one open.
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center justify-center border border-[#cdd3dd] bg-white rounded-lg px-3 py-1.5 text-xs font-semibold text-[#1d2129] hover:bg-slate-50 transition-colors shadow-2xs"
        >
          Cancel
        </button>
      </div>

      <div className="text-[11px] text-[#98a0ae] leading-relaxed">
        Finished pages appear on the right as they complete.
      </div>
    </div>
  );
};

export default PdfProgressView;
