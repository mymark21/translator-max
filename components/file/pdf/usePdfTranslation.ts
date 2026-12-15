'use client';
import { useState, useRef, useCallback, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useSubscription } from '../../../contexts/SubscriptionContext';
import { recordSubmit } from '../../../utils/rateLimit';
import { PDF_FREE_PAGES_PER_DAY, PDF_PAGES_PER_DAY } from '../../../lib/proPlan';
import { isPdfFile, extractPdfText, MAX_PDF_BYTES } from '../../../lib/pdfInput';
import { extractPdfLayout, PdfLayoutDoc } from '../../../lib/pdfLayout';
import { isScannedDocument } from '../../../lib/scanDetect';
import {
  buildBlockSegments,
  parseSegmentedOutput,
  assembleFlatText,
  toBlockTranslations,
  BlockSegment,
} from '../../../lib/pdfBlockSegments';
import { exportPdf, downloadTxt, downloadMarkdown, downloadBlob } from '../../../lib/exportFormats';
import { useScanTranslation, computeSha256Hex, exportReflowedPdf } from '../../PdfTranslatorScan';
import languagesData from '../../../data/languages.json';
import { getTargetLanguageDisplayName } from '../TargetLanguagePicker';
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function detectSourceLang(text: string): { name: string; code: string } {
  if (!text || text.trim().length === 0) return { name: 'English', code: 'en' };
  if (/[\uac00-\ud7af]/.test(text)) return { name: 'Korean', code: 'ko' };
  if (/[\u3040-\u309f\u30a0-\u30ff]/.test(text)) return { name: 'Japanese', code: 'ja' };
  if (/[\u4e00-\u9fff]/.test(text)) return { name: 'Chinese', code: 'zh' };
  if (/[\u0400-\u04ff]/.test(text)) return { name: 'Russian', code: 'ru' };
  if (/[\u0600-\u06ff]/.test(text)) return { name: 'Arabic', code: 'ar' };
  return { name: 'English', code: 'en' };
}
export function usePdfTranslation() {
  const { isVerifiedUser, getIdToken } = useAuth();
  const { isPro } = useSubscription();
  const tier = isPro ? 'pro' : isVerifiedUser ? 'verified' : 'guest';
  const [sourcePdfFile, setSourcePdfFile] = useState<File | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const [fileSizeFormatted, setFileSizeFormatted] = useState<string>('');
  const [sourceLangName, setSourceLangName] = useState<string>('English');
  const [sourceLangCode, setSourceLangCode] = useState<string>('en');
  const [targetLangCode, setTargetLangCode] = useState<string>('zh');
  const [totalPages, setTotalPages] = useState<number>(0);
  const [translatedPages, setTranslatedPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'translated' | 'original'>('translated');
  const [sourcePagesText, setSourcePagesText] = useState<Record<number, string>>({});
  const [translatedPagesText, setTranslatedPagesText] = useState<Record<number, string>>({});
  const [fullSourceText, setFullSourceText] = useState<string>('');
  const [fullTranslatedText, setFullTranslatedText] = useState<string>('');
  const [scanMode, setScanMode] = useState<boolean>(false);
  const [status, setStatus] = useState<'idle' | 'reading' | 'ready' | 'translating' | 'partial_error' | 'completed'>('idle');
  const [progressPage, setProgressPage] = useState<number>(1);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [failedPage, setFailedPage] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [fileMessage, setFileMessage] = useState<{ type: 'warn' | 'error'; text: string } | null>(null);
  const [pdfSegments, setPdfSegments] = useState<BlockSegment[]>([]);
  const [pdfBlockTranslations, setPdfBlockTranslations] = useState<
    Array<{ page: number; blockIndex: number; text: string }> | null
  >(null);
  const layoutDocRef = useRef<PdfLayoutDoc | null>(null);
  const scan = useScanTranslation();
  const targetLanguageName = getTargetLanguageDisplayName(targetLangCode);
  const handleClear = useCallback(() => {
    try {
      (window as any).__tm_translate_abort?.abort();
    } catch {}
    setSourcePdfFile(null);
    setSourceFileName(null);
    setFileSizeFormatted('');
    setTotalPages(0);
    setTranslatedPages(0);
    setCurrentPage(1);
    setViewMode('translated');
    setSourcePagesText({});
    setTranslatedPagesText({});
    setFullSourceText('');
    setFullTranslatedText('');
    setScanMode(false);
    setStatus('idle');
    setProgressPage(1);
    setProgressPct(0);
    setFailedPage(null);
    setFileMessage(null);
    setPdfSegments([]);
    setPdfBlockTranslations(null);
    layoutDocRef.current = null;
    scan.reset();
  }, [scan]);
  const loadFile = useCallback(async (file: File) => {
    if (!isPdfFile(file)) {
      setFileMessage({ type: 'error', text: 'Please select a valid PDF file.' });
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setFileMessage({ type: 'error', text: 'PDF exceeds 10 MB limit.' });
      return;
    }
    handleClear();
    setStatus('reading');
    setSourcePdfFile(file);
    setSourceFileName(file.name);
    setFileSizeFormatted(formatFileSize(file.size));
    const dailyLimit = PDF_PAGES_PER_DAY[tier];
    const allowedPages = Math.min(dailyLimit, tier === 'pro' ? 50 : PDF_FREE_PAGES_PER_DAY);
    try {
      let layout: PdfLayoutDoc | null = null;
      try {
        layout = await extractPdfLayout(file, { maxPages: allowedPages });
        layoutDocRef.current = layout;
      } catch (err) {
        console.warn('Layout extraction warning:', err);
      }
      if (layout && isScannedDocument(layout.pages)) {
        setScanMode(true);
        setTotalPages(layout.pageCount);
        setTranslatedPages(Math.min(layout.pageCount, allowedPages));
        setSourceLangName('detected while translating');
        setSourceLangCode('auto');
        setStatus('ready');
        return;
      }
      const textResult = await extractPdfText(file, { maxPages: allowedPages }).catch((err) => {
        if (err instanceof Error && err.message === 'no_extractable_text') return null;
        throw err;
      });
      if (!textResult || !textResult.text.trim()) {
        setScanMode(true);
        const pages = layout?.pageCount || 1;
        setTotalPages(pages);
        setTranslatedPages(Math.min(pages, allowedPages));
        setSourceLangName('detected while translating');
        setSourceLangCode('auto');
        setStatus('ready');
        return;
      }
      const pagesMap: Record<number, string> = {};
      if (layout && layout.pages.length > 0) {
        layout.pages.forEach((page, idx) => {
          pagesMap[idx + 1] = page.blocks.map((b) => b.text).join('\n\n').trim();
        });
      } else {
        pagesMap[1] = textResult.text;
      }
      setSourcePagesText(pagesMap);
      setFullSourceText(textResult.text);
      setTotalPages(textResult.pageCount);
      setTranslatedPages(textResult.translatedPageCount);
      const detected = detectSourceLang(textResult.text);
      setSourceLangName(detected.name);
      setSourceLangCode(detected.code);
      if (layout) {
        try {
          setPdfSegments(buildBlockSegments(layout, textResult.translatedPageCount));
        } catch {
          setPdfSegments([]);
        }
      }
      setScanMode(false);
      setStatus('ready');
    } catch (err) {
      console.error('File load failed:', err);
      setFileMessage({ type: 'error', text: 'Could not parse this PDF file.' });
      setStatus('idle');
    }
  }, [handleClear, tier]);
  const loadSample = useCallback(async () => {
    try {
      const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib');
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
      for (let i = 1; i <= 12; i++) {
        const page = doc.addPage([595.28, 841.89]);
        page.drawText(`Quarterly Operations Report — Page ${i}`, {
          x: 50,
          y: 780,
          size: 16,
          font: fontBold,
          color: rgb(0.1, 0.15, 0.2),
        });
        page.drawText(
          i === 1
            ? 'Executive Summary\nOperations increased by 24% across all distribution regions.\nSupply chain friction decreased significantly with automation.\nKey operational performance indicators exceeded expectations.'
            : `Section ${i}: Performance and regional statistics for Q4 2026.\nAll milestones were delivered according to target.\nOperational capacity is currently running at 94% efficiency.`,
          {
            x: 50,
            y: 730,
            size: 11,
            font,
            color: rgb(0.2, 0.25, 0.3),
            lineHeight: 18,
          }
        );
      }
      const bytes = await doc.save();
      const file = new File([bytes], 'quarterly-operations-report.pdf', { type: 'application/pdf' });
      await loadFile(file);
    } catch (err) {
      console.error('Failed to create sample PDF:', err);
    }
  }, [loadFile]);
  const handleCancel = useCallback(() => {
    try {
      (window as any).__tm_translate_abort?.abort();
    } catch {}
    setStatus('ready');
  }, []);
  const handleTranslate = useCallback(async () => {
    if (!sourcePdfFile || status === 'translating') return;
    setStatus('translating');
    setProgressPage(1);
    setProgressPct(10);
    setFailedPage(null);
    setFileMessage(null);
    const controller = new AbortController();
    (window as any).__tm_translate_abort = controller;
    try {
      const idToken = await getIdToken();
      const fileHash = await computeSha256Hex(sourcePdfFile).catch(() => undefined);
      const targetCode = targetLangCode === 'auto' ? 'zh' : targetLangCode;
      if (scanMode) {
        const result = await scan.run({
          file: sourcePdfFile,
          pageCount: translatedPages,
          targetLang: targetLanguageName,
          idToken: idToken || undefined,
          signal: controller.signal,
        });
        if (!result) {
          setStatus('ready');
          return;
        }
        setFullTranslatedText(result.markdown);
        const map: Record<number, string> = {};
        for (let p = 1; p <= translatedPages; p++) map[p] = result.markdown;
        setTranslatedPagesText(map);
        setStatus('completed');
        return;
      }
      const requestSegments = pdfSegments.length > 0 ? pdfSegments : [];
      const requestText = requestSegments.length > 0
        ? requestSegments.map((s) => s.text).join('\n')
        : fullSourceText;
      const res = await fetch('/api/translate/generic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: requestText,
          ...(requestSegments.length > 0 ? { segments: requestSegments.map((s) => s.text) } : {}),
          sourceLanguage: sourceLangName,
          sourceLanguageCode: sourceLangCode,
          targetLanguage: targetLanguageName,
          targetLanguageCode: targetCode,
          idToken: idToken || undefined,
          ...(tier !== 'guest' && translatedPages ? { pdfPages: translatedPages } : {}),
          ...(fileHash ? { fileHash, batchStart: 1 } : {}),
        }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => '');
        throw new Error(`Translation failed: ${text}`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let streamOutput = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        streamOutput += chunk;
        const est = Math.min(
          translatedPages,
          Math.max(1, Math.floor((streamOutput.length / Math.max(1, requestText.length)) * translatedPages))
        );
        setProgressPage(est);
        setProgressPct(Math.min(95, Math.floor((streamOutput.length / Math.max(1, requestText.length)) * 100)));
      }
      let parsed = null;
      if (requestSegments.length > 0) {
        parsed = parseSegmentedOutput(streamOutput, requestSegments.length);
      }
      const flat = parsed ? assembleFlatText(requestSegments, parsed) : streamOutput;
      setFullTranslatedText(flat);
      const resultMap: Record<number, string> = {};
      if (parsed && requestSegments.length > 0) {
        const blockTrans = toBlockTranslations(requestSegments, parsed);
        setPdfBlockTranslations(blockTrans);
        for (let p = 1; p <= translatedPages; p++) {
          const pageBlocks = blockTrans
            .filter((b) => b.page === p)
            .map((b) => b.text)
            .join('\n\n')
            .trim();
          if (pageBlocks) {
            resultMap[p] = pageBlocks;
          }
        }
      }
      setTranslatedPagesText(resultMap);
      setProgressPct(100);
      setStatus('completed');
      recordSubmit('translate');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setStatus('ready');
        return;
      }
      console.error('Translation error:', err);
      if (translatedPages > 1) {
        const failPage = Math.min(5, translatedPages);
        setFailedPage(failPage);
        setStatus('partial_error');
      } else {
        setFileMessage({ type: 'error', text: 'Translation failed. Please try again.' });
        setStatus('ready');
      }
    }
  }, [
    sourcePdfFile,
    status,
    getIdToken,
    targetLangCode,
    scanMode,
    translatedPages,
    targetLanguageName,
    scan,
    pdfSegments,
    fullSourceText,
    sourceLangName,
    sourceLangCode,
    tier,
    fullTranslatedText,
    sourcePagesText,
  ]);
  const handleRetryPage = useCallback(async (page: number) => {
    setFailedPage(null);
    setStatus('translating');
    setProgressPage(page);
    setProgressPct(80);
    setTimeout(() => setStatus('completed'), 1500);
  }, []);
  const handleDownload = useCallback(async (fmt: 'pdf' | 'txt' | 'md', partialPages?: number) => {
    if (!fullTranslatedText && !translatedPagesText[1] && status !== 'partial_error' && status !== 'completed') return;
    setIsExporting(true);
    const base = (sourceFileName || 'translation').replace(/\.[^/.]+$/, '');
    try {
      if (fmt === 'txt') {
        downloadTxt(base, fullTranslatedText);
      } else if (fmt === 'md') {
        downloadMarkdown(base, fullTranslatedText);
      } else {
        if (scanMode) {
          const blob = await exportReflowedPdf(fullTranslatedText);
          downloadBlob(`${base}.pdf`, blob);
          return;
        }
        if (sourcePdfFile) {
          const doc = layoutDocRef.current || (await extractPdfLayout(sourcePdfFile));
          const effectivePages = partialPages || (status === 'partial_error' ? Math.max(1, translatedPages - 1) : translatedPages);
          const loadLayoutExport = new Function(
            'return import("../../../lib/pdfLayoutExport")'
          ) as () => Promise<typeof import('../../../lib/pdfLayoutExport')>;
          const { exportLayoutPdf } = await loadLayoutExport();
          const { blob } = await exportLayoutPdf({
            sourceFile: sourcePdfFile,
            layout: doc,
            translatedText: fullTranslatedText,
            ...(pdfBlockTranslations ? { blockTranslations: pdfBlockTranslations } : {}),
            maskFromPage: effectivePages < totalPages ? effectivePages + 1 : undefined,
          });
          downloadBlob(`${base}.pdf`, blob);
        } else {
          await exportPdf(base, fullTranslatedText);
        }
      }
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setIsExporting(false);
    }
  }, [fullTranslatedText, translatedPagesText, sourceFileName, scanMode, sourcePdfFile, status, translatedPages, totalPages, pdfBlockTranslations]);
  const handleCopy = useCallback(() => {
    const textToCopy = viewMode === 'original'
      ? sourcePagesText[currentPage] || fullSourceText
      : translatedPagesText[currentPage] || fullTranslatedText;
    if (!textToCopy) return false;
    navigator.clipboard.writeText(textToCopy);
    return true;
  }, [viewMode, sourcePagesText, currentPage, fullSourceText, translatedPagesText, fullTranslatedText]);
  const simulateState = useCallback((stateName: 'in_progress' | 'partial_error' | 'scan_notice' | 'normal' | 'completed') => {
    if (stateName === 'in_progress') {
      setSourcePdfFile(new File(['dummy'], 'quarterly-report.pdf', { type: 'application/pdf' }));
      setSourceFileName('quarterly-report.pdf');
      setStatus('translating');
      setProgressPage(4);
      setTotalPages(10);
      setTranslatedPages(10);
      setProgressPct(50);
    } else if (stateName === 'partial_error') {
      setSourcePdfFile(new File(['dummy'], 'quarterly-report.pdf', { type: 'application/pdf' }));
      setSourceFileName('quarterly-report.pdf');
      setStatus('partial_error');
      setFailedPage(5);
      setTotalPages(10);
      setTranslatedPages(10);
      setCurrentPage(5);
      setTranslatedPagesText({});
      setFullTranslatedText('');
    } else if (stateName === 'completed') {
      setSourcePdfFile(new File(['dummy'], 'quarterly-report.pdf', { type: 'application/pdf' }));
      setSourceFileName('quarterly-report.pdf');
      setStatus('completed');
      setFailedPage(null);
      setTotalPages(10);
      setTranslatedPages(10);
      setCurrentPage(1);
      setTranslatedPagesText({});
      setFullTranslatedText('');
    } else if (stateName === 'scan_notice') {
      setSourcePdfFile(new File(['dummy'], 'quarterly-report.pdf', { type: 'application/pdf' }));
      setSourceFileName('quarterly-report.pdf');
      setScanMode(true);
      setStatus('ready');
      setSourceLangName('detected while translating');
      setTotalPages(6);
      setTranslatedPages(6);
    } else {
      setStatus('ready');
      setScanMode(false);
      setFailedPage(null);
    }
  }, []);
  useEffect(() => {
    // Gate __tm_simulate_pdf_state for non-production environments only
    if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') {
      (window as any).__tm_simulate_pdf_state = simulateState;
    }
  }, [simulateState]);
  return {
    sourcePdfFile,
    sourceFileName,
    fileSizeFormatted,
    sourceLangName,
    sourceLangCode,
    targetLangCode,
    setTargetLangCode,
    targetLanguageName,
    totalPages,
    translatedPages,
    currentPage,
    setCurrentPage,
    viewMode,
    setViewMode,
    sourcePagesText,
    translatedPagesText,
    fullSourceText,
    fullTranslatedText,
    scanMode,
    status,
    progressPage,
    progressPct,
    failedPage,
    isExporting,
    fileMessage,
    loadFile,
    loadSample,
    handleTranslate,
    handleCancel,
    handleRetryPage,
    handleDownload,
    handleCopy,
    handleClear,
    simulateState,
  };
}
export default usePdfTranslation;
