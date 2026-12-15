'use client';

import React from 'react';
import usePdfTranslation from './usePdfTranslation';
import FileDropzone from '../FileDropzone';
import PdfSourcePane from './PdfSourcePane';
import PdfResultPane from './PdfResultPane';

import { FileWorkspaceContext } from '../FileWorkspace';

export interface PdfWorkspaceContentProps {
  initialFile?: File | null;
  onReset?: () => void;
  className?: string;
}

export const PdfWorkspaceContent: React.FC<PdfWorkspaceContentProps> = ({
  initialFile,
  onReset,
  className = '',
}) => {
  const trans = usePdfTranslation();
  const { setHasStickyBar } = React.useContext(FileWorkspaceContext);

  React.useEffect(() => {
    if (initialFile) {
      void trans.loadFile(initialFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  const handleClear = () => {
    trans.handleClear();
    if (onReset) onReset();
  };

  const isFileLoaded = Boolean(trans.sourcePdfFile);
  const hasResult =
    isFileLoaded &&
    (trans.status === 'completed' ||
      trans.status === 'partial_error' ||
      Boolean(trans.fullTranslatedText) ||
      Boolean(trans.translatedPagesText[1]));

  React.useEffect(() => {
    setHasStickyBar(hasResult);
    return () => setHasStickyBar(false);
  }, [hasResult, setHasStickyBar]);

  const currentResultText =
    trans.viewMode === 'original'
      ? trans.sourcePagesText[trans.currentPage] || (trans.totalPages === 1 ? trans.fullSourceText : '')
      : trans.translatedPagesText[trans.currentPage] || (trans.totalPages === 1 ? trans.fullTranslatedText : '');

  const attemptedPages = trans.translatedPages > 0 ? trans.translatedPages : trans.totalPages;
  const readyPagesCount = trans.failedPage ? Math.max(1, attemptedPages - 1) : attemptedPages;

  return (
    <div className={`grid grid-cols-1 lg:grid-cols-2 min-h-[380px] lg:min-h-[420px] ${className}`}>
      {/* Left Column (Source or Dropzone) */}
      {!isFileLoaded ? (
        <FileDropzone
          onFileSelect={(f) => void trans.loadFile(f)}
          targetLangCode={trans.targetLangCode}
          onTargetLangChange={trans.setTargetLangCode}
          onTrySample={() => void trans.loadSample()}
          isReading={trans.status === 'reading'}
          format="pdf"
        />
      ) : (
        <PdfSourcePane
          sourceFileName={trans.sourceFileName || 'document.pdf'}
          fileSizeFormatted={trans.fileSizeFormatted}
          sourceLangName={trans.sourceLangName}
          targetLangCode={trans.targetLangCode}
          onTargetLangChange={trans.setTargetLangCode}
          targetLanguageName={trans.targetLanguageName}
          totalPages={trans.totalPages}
          translatedPages={trans.translatedPages}
          currentPage={trans.currentPage}
          onSelectPage={trans.setCurrentPage}
          pageText={trans.sourcePagesText[trans.currentPage] || trans.fullSourceText}
          status={trans.status}
          progressPage={trans.progressPage}
          progressPct={trans.progressPct}
          failedPage={trans.failedPage}
          scanMode={trans.scanMode}
          onTranslate={() => void trans.handleTranslate()}
          onCancel={trans.handleCancel}
          onRetryPage={(p) => void trans.handleRetryPage(p)}
          onDownloadPartial={() => void trans.handleDownload('pdf', readyPagesCount)}
          onClear={handleClear}
          fileMessage={trans.fileMessage}
        />
      )}

      {/* Right Column (Result) */}
      <PdfResultPane
        targetLanguageName={trans.targetLanguageName}
        viewMode={trans.viewMode}
        onViewModeChange={trans.setViewMode}
        currentPage={trans.currentPage}
        totalPages={trans.totalPages}
        translatedPages={trans.translatedPages}
        displayText={currentResultText}
        scanMode={trans.scanMode}
        isExporting={trans.isExporting}
        hasResult={hasResult}
        status={trans.status}
        failedPage={trans.failedPage}
        onSelectPage={trans.setCurrentPage}
        onCopy={trans.handleCopy}
        onDownload={(fmt) => void trans.handleDownload(fmt, trans.status === 'partial_error' ? readyPagesCount : undefined)}
      />
    </div>
  );
};

export default PdfWorkspaceContent;
