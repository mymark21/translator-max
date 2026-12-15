'use client';

import React from 'react';
import dynamic from 'next/dynamic';

const PdfWorkspaceContent = dynamic(
  () => import('./file/pdf/PdfWorkspaceContent'),
  { ssr: false }
);

export interface Language {
  code: string;
  name: string;
}

export interface PdfTranslatorProps {
  initialFile?: File | null;
  file?: File | null;
  defaultSource?: Language;
  defaultTarget?: Language;
  onReset?: () => void;
  onDismiss?: () => void;
  translatorId?: string;
  translatorName?: string;
  targetLangCode?: string;
  onTargetLangChange?: (code: string) => void;
}

export const PdfTranslator: React.FC<PdfTranslatorProps> = ({
  initialFile,
  file,
  onReset,
  onDismiss,
}) => {
  const activeFile = file || initialFile || null;
  const handleReset = onReset || onDismiss;

  return (
    <div id="pdf-translator" className="bg-white rounded-lg shadow-sm border border-[#cdd3dd] overflow-hidden">
      <PdfWorkspaceContent
        initialFile={activeFile}
        onReset={handleReset}
      />
    </div>
  );
};

export default PdfTranslator;
