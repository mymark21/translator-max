'use client';

import React from 'react';
import { Upload } from 'lucide-react';
import { cn } from '@/components/ui/cn';

export interface TranslatorShellProps {
  /** Optional top bar (language selectors / tone bar / flavor bar). */
  headerBar?: React.ReactNode;

  /* Drag-and-drop overlay */
  isDraggingFile?: boolean;
  dragOverlayTitle?: React.ReactNode;
  dragOverlaySubtitle?: React.ReactNode;
  onDragEnter?: React.DragEventHandler<HTMLDivElement>;
  onDragOver?: React.DragEventHandler<HTMLDivElement>;
  onDragLeave?: React.DragEventHandler<HTMLDivElement>;
  onDrop?: React.DragEventHandler<HTMLDivElement>;

  /* Left (input) pane */
  sourceLabel?: React.ReactNode;
  sourceActions?: React.ReactNode;
  sourceBody?: React.ReactNode;
  sourceFooter?: React.ReactNode;

  /* Mobile action bar rendered between panes on <lg */
  mobileActionBar?: React.ReactNode;

  /* Right (output) pane */
  targetLabel?: React.ReactNode;
  targetActions?: React.ReactNode;
  targetBody?: React.ReactNode;
  targetFooter?: React.ReactNode;
  outputRef?: React.Ref<HTMLDivElement>;

  /** Calm post-translation bar rendered OUTSIDE the translator card. */
  postResultBar?: React.ReactNode;
  /** Modals rendered after the card. */
  modals?: React.ReactNode;

  id?: string;
  className?: string;
}

/**
 * Reusable anti-jitter dual-pane translator workspace skeleton.
 * Shared by LanguageTranslator and TranslationArea.
 */
export function TranslatorShell({
  headerBar,
  isDraggingFile = false,
  dragOverlayTitle = 'Drop .txt, .md, or .pdf to translate',
  dragOverlaySubtitle,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  sourceLabel,
  sourceActions,
  sourceBody,
  sourceFooter,
  mobileActionBar,
  targetLabel,
  targetActions,
  targetBody,
  targetFooter,
  outputRef,
  postResultBar,
  modals,
  id,
  className,
}: TranslatorShellProps) {
  return (
    <>
      <div
        id={id}
        className={cn(
          'relative bg-white rounded-2xl border border-slate-200/90 shadow-card overflow-visible',
          className,
        )}
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        {isDraggingFile && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50/95 backdrop-blur-sm pointer-events-none">
            <Upload size={32} className="text-indigo-600 mb-2" />
            <p className="text-base font-semibold text-indigo-950">{dragOverlayTitle}</p>
            {dragOverlaySubtitle ? (
              <p className="text-xs text-indigo-700 mt-1">{dragOverlaySubtitle}</p>
            ) : null}
          </div>
        )}

        {headerBar ? (
          <div className="border-b border-slate-200/80 bg-slate-50/70 rounded-t-2xl">
            {headerBar}
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-2 min-h-0 lg:min-h-[340px]">
          {/* Left pane — source / input */}
          <div className="min-w-0 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200/80 relative">
            <div className="min-h-[44px] flex items-center justify-between gap-2 px-4 py-2 border-b border-slate-100">
              <div className="truncate min-w-0">{sourceLabel}</div>
              <div className="shrink-0 flex items-center gap-1">{sourceActions}</div>
            </div>
            <div className="flex-1 min-w-0 flex flex-col p-3.5 sm:p-4">{sourceBody}</div>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 bg-white lg:rounded-bl-2xl">
              {sourceFooter}
            </div>
          </div>

          {mobileActionBar ? (
            <div className="lg:hidden border-b border-slate-200/80 bg-slate-50/70">
              {mobileActionBar}
            </div>
          ) : null}

          {/* Right pane — translation output */}
          <div
            ref={outputRef}
            className="min-w-0 flex flex-col bg-slate-50/40 relative scroll-mt-20"
          >
            <div className="min-h-[44px] flex items-center justify-between gap-2 px-4 py-2 border-b border-slate-200/70">
              <div className="truncate min-w-0">{targetLabel}</div>
              <div className="shrink-0 flex items-center gap-1 flex-nowrap">{targetActions}</div>
            </div>
            <div className="flex-1 min-w-0 flex flex-col p-3.5 sm:p-4">{targetBody}</div>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-200/70 bg-slate-50/60 rounded-b-2xl lg:rounded-bl-none lg:rounded-br-2xl">
              {targetFooter}
            </div>
          </div>
        </div>
      </div>

      {postResultBar ? <div className="mt-3">{postResultBar}</div> : null}
      {modals}
    </>
  );
}

export default TranslatorShell;
