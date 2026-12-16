'use client';

import React from 'react';
import type { SamplePair } from '../../lib/translatorExperience';

interface PopularPhrasesSectionProps {
  translatorName: string;
  sourceLabel: string;
  targetLabel: string;
  samplePairs: SamplePair[];
}

/**
 * Server-rendered table of authentic example phrase pairs for a translator.
 * Indexed directly in initial HTML for SEO/GEO while offering one-click
 * loading into `#translator` via the `tm:try-phrase` custom event.
 */
export default function PopularPhrasesSection({
  translatorName,
  sourceLabel,
  targetLabel,
  samplePairs,
}: PopularPhrasesSectionProps) {
  if (!samplePairs || samplePairs.length === 0) {
    return null;
  }

  const handleTryPhrase = (text: string) => {
    window.dispatchEvent(new CustomEvent('tm:try-phrase', { detail: { text } }));
    const targetEl = document.getElementById('translator');
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <section
      aria-labelledby="popular-phrases-heading"
      className="mt-8 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="popular-phrases-heading" className="text-lg sm:text-xl font-bold text-slate-900">
          Popular {translatorName} Examples
        </h2>
        <span className="text-xs text-slate-500">
          Click any phrase to translate it above
        </span>
      </div>

      <table className="w-full text-left border-collapse">
        <thead className="hidden sm:table-header-group bg-slate-50/80 border-b border-slate-200/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th scope="col" className="py-3 px-5">
              {sourceLabel}
            </th>
            <th scope="col" className="py-3 px-5">
              {targetLabel}
            </th>
            <th scope="col" className="py-3 px-5 w-24 text-right">
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {samplePairs.map((pair, idx) => (
            <tr
              key={`${pair.source}-${idx}`}
              className="block sm:table-row p-4 sm:p-0 hover:bg-slate-50/70 transition-colors"
            >
              <td className="block sm:table-cell sm:py-3.5 sm:px-5 align-top">
                <span className="sm:hidden block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                  {sourceLabel}
                </span>
                <span className="text-sm font-medium text-slate-900 break-words">
                  {pair.source}
                </span>
              </td>
              <td className="block sm:table-cell sm:py-3.5 sm:px-5 mt-2 sm:mt-0 align-top">
                <span className="sm:hidden block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                  {targetLabel}
                </span>
                <div className="text-sm font-semibold text-indigo-700 break-words">
                  {pair.target}
                </div>
                {pair.note && (
                  <p className="text-xs text-slate-500 mt-0.5">{pair.note}</p>
                )}
              </td>
              <td className="block sm:table-cell sm:py-3.5 sm:px-5 mt-3 sm:mt-0 sm:text-right align-middle whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleTryPhrase(pair.source)}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 transition-colors cursor-pointer"
                >
                  Try →
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
