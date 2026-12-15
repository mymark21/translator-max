'use client';

import React, { useState, useRef } from 'react';
import TargetLanguagePicker from './TargetLanguagePicker';

export interface FileDropzoneProps {
  onFileSelect: (file: File) => void;
  targetLangCode: string;
  onTargetLangChange: (code: string) => void;
  onTrySample?: () => void;
  isReading?: boolean;
  accept?: string;
  format?: 'pdf' | 'txt' | 'md';
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  onFileSelect,
  targetLangCode,
  onTargetLangChange,
  onTrySample,
  isReading = false,
  accept = '.pdf,application/pdf',
  format = 'pdf',
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const formatUpper = format.toUpperCase();
  const title = `Drop your ${formatUpper} here or click to choose`;
  const limits =
    format === 'pdf'
      ? 'PDF up to 10 MB · 50 pages. Encrypted PDFs are not supported.'
      : 'Files up to 5 MB. UTF-8 encoded text.';

  return (
    <div className="flex flex-col gap-3.5 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-[#e4e7ed]">
      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`border-[1.6px] border-dashed rounded-[10px] py-9 px-4 sm:px-6 text-center transition-all cursor-pointer select-none ${
          isDragOver
            ? 'border-[#2f6bff] bg-[#eef3ff]'
            : 'border-[#cdd3dd] bg-white hover:border-[#2f6bff]/70 hover:bg-slate-50/60'
        }`}
      >
        <div className="text-[12.5px] text-[#5c6472]">
          <span className="font-bold text-[#1d2129]">{title}</span>
        </div>
        <div className="text-[11px] text-[#98a0ae] mt-2 leading-[1.7]">
          {limits}
          <br />
          No account needed. Files are deleted within 1 hour.
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFileSelect(f);
            e.target.value = '';
          }}
        />
      </div>

      <div className="flex items-center gap-2 pt-0.5">
        <TargetLanguagePicker
          value={targetLangCode}
          onChange={onTargetLangChange}
          label="Translate to"
        />
      </div>

      <div className="text-[11px] text-[#98a0ae] leading-relaxed">
        Pick your language now — we detect the source automatically.
      </div>

      {onTrySample && (
        <div>
          <button
            type="button"
            onClick={onTrySample}
            className="text-[11px] text-[#2f6bff] hover:underline font-medium text-left inline-flex items-center gap-1"
          >
            Try a sample {formatUpper} →
          </button>
        </div>
      )}
    </div>
  );
};

export default FileDropzone;
