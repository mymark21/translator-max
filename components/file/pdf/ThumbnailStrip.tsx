'use client';

import React from 'react';
import { Lock } from 'lucide-react';

export interface ThumbnailStripProps {
  totalPages: number;
  allowedPages: number;
  currentPage: number;
  onSelectPage: (page: number) => void;
  className?: string;
}

export const ThumbnailStrip: React.FC<ThumbnailStripProps> = ({
  totalPages,
  allowedPages,
  currentPage,
  onSelectPage,
  className = '',
}) => {
  if (totalPages <= 0) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div
      className={`flex gap-1.5 overflow-x-auto py-1 scrollbar-thin scrollbar-thumb-slate-200 select-none ${className}`}
      role="tablist"
      aria-label="PDF Pages"
    >
      {pages.map((page) => {
        const isLocked = page > allowedPages;
        const isActive = page === currentPage;

        if (isLocked) {
          return (
            <div
              key={page}
              onClick={() => onSelectPage(page)}
              title={`Page ${page} (Locked)`}
              className="relative shrink-0 w-[40px] h-[52px] border border-dashed border-[#cdd3dd] rounded-[4px] bg-[repeating-linear-gradient(135deg,#f5f6f9,#f5f6f9_5px,#eceef3_5px,#eceef3_10px)] cursor-pointer flex items-center justify-center text-[#98a0ae] hover:border-slate-400 transition"
            >
              <Lock size={12} className="text-[#98a0ae]" />
            </div>
          );
        }

        return (
          <button
            key={page}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectPage(page)}
            className={`shrink-0 w-[40px] h-[52px] border rounded-[4px] flex items-end justify-center pb-1 text-[9px] transition-all cursor-pointer ${
              isActive
                ? 'border-[#2f6bff] shadow-[0_0_0_2px_#eef3ff] text-[#1b4ed8] font-bold bg-white'
                : 'border-[#cdd3dd] bg-[#fbfbfc] text-[#98a0ae] hover:border-slate-400'
            }`}
          >
            {page}
          </button>
        );
      })}
    </div>
  );
};

export default ThumbnailStrip;
