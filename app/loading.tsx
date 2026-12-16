import React from 'react';

export default function Loading() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="animate-pulse">
        {/* Centered title block — mirrors ToolPageLayout hero */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="mx-auto h-8 w-72 max-w-[80%] rounded-lg bg-slate-200/80" />
          <div className="mx-auto mt-3 h-4 w-96 max-w-[90%] rounded-md bg-slate-200/60" />
        </div>

        {/* ONE unified split card — mirrors TranslatorShell */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card overflow-hidden">
          <div className="min-h-[44px] flex items-center gap-2 px-4 py-2 border-b border-slate-200/80 bg-slate-50/70 rounded-t-2xl">
            <div className="h-5 w-40 rounded-md bg-slate-200/70" />
            <div className="ml-auto h-5 w-16 rounded-full bg-slate-200/60" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80 min-h-0 lg:min-h-[340px]">
            {/* Left (input) pane */}
            <div className="min-w-0 flex flex-col">
              <div className="min-h-[44px] flex items-center justify-between gap-2 px-4 py-2 border-b border-slate-100">
                <div className="h-4 w-24 rounded-md bg-slate-200/70" />
                <div className="h-5 w-16 rounded-full bg-slate-200/50" />
              </div>
              <div className="flex-1 p-3.5 sm:p-4 space-y-3">
                <div className="h-3.5 w-full rounded bg-slate-200/70" />
                <div className="h-3.5 w-11/12 rounded bg-slate-200/60" />
                <div className="h-3.5 w-4/5 rounded bg-slate-200/60" />
                <div className="h-3.5 w-2/3 rounded bg-slate-200/50" />
              </div>
              <div className="mt-auto flex items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 lg:rounded-bl-2xl">
                <div className="h-4 w-20 rounded bg-slate-200/50" />
                <div className="h-8 w-28 rounded-xl bg-slate-200/60" />
              </div>
            </div>

            {/* Right (output) pane */}
            <div className="min-w-0 flex flex-col bg-slate-50/40">
              <div className="min-h-[44px] flex items-center justify-between gap-2 px-4 py-2 border-b border-slate-200/70">
                <div className="h-4 w-24 rounded-md bg-slate-200/70" />
                <div className="h-5 w-16 rounded-full bg-slate-200/50" />
              </div>
              <div className="flex-1 p-3.5 sm:p-4 space-y-3">
                <div className="h-3.5 w-full rounded bg-slate-200/60" />
                <div className="h-3.5 w-10/12 rounded bg-slate-200/50" />
                <div className="h-3.5 w-3/4 rounded bg-slate-200/50" />
                <div className="h-3.5 w-1/2 rounded bg-slate-200/40" />
              </div>
              <div className="mt-auto flex items-center justify-between gap-2 px-4 py-3 border-t border-slate-200/70 bg-slate-50/60 rounded-b-2xl">
                <div className="h-4 w-20 rounded bg-slate-200/50" />
                <div className="h-8 w-28 rounded-xl bg-slate-200/60" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
