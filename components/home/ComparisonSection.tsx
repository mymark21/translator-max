import Link from 'next/link';
import { Check, Minus, ArrowRight } from 'lucide-react';

interface ComparisonRow {
  feature: string;
  translatorMax: string | boolean;
  deepl: string | boolean;
  googleTranslate: string | boolean;
}

const ROWS: ComparisonRow[] = [
  {
    feature: 'Supported Languages',
    translatorMax: '65+ global languages',
    deepl: '~33 languages',
    googleTranslate: '130+ languages',
  },
  {
    feature: 'Free Tone & Formality Control (5 modes)',
    translatorMax: true,
    deepl: 'Paid Pro only (select languages)',
    googleTranslate: false,
  },
  {
    feature: 'Context-Aware Disambiguation Hint',
    translatorMax: true,
    deepl: false,
    googleTranslate: false,
  },
  {
    feature: 'Layout-Preserving PDF, Markdown & TXT',
    translatorMax: true,
    deepl: 'Strict monthly file cap on free',
    googleTranslate: 'Basic document layout',
  },
  {
    feature: '500+ Specialty & Dialect Translators',
    translatorMax: true,
    deepl: false,
    googleTranslate: false,
  },
  {
    feature: 'Create Your Own Custom AI Translator',
    translatorMax: true,
    deepl: false,
    googleTranslate: false,
  },
  {
    feature: 'Local-First Privacy History & Favorites',
    translatorMax: true,
    deepl: 'Saved glossary (account required)',
    googleTranslate: 'Cloud-synced when signed in',
  },
];

function CellValue({ value, highlight = false }: { value: string | boolean; highlight?: boolean }) {
  if (value === true) {
    return (
      <span
        className={`inline-flex items-center gap-1 font-semibold ${
          highlight ? 'text-emerald-700' : 'text-slate-700'
        }`}
      >
        <Check size={16} className={highlight ? 'text-emerald-600' : 'text-slate-500'} />
        Included
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center gap-1 text-slate-400">
        <Minus size={16} />
        Not available
      </span>
    );
  }
  return <span className={highlight ? 'font-medium text-slate-900' : 'text-slate-600'}>{value}</span>;
}

export default function ComparisonSection() {
  return (
    <section className="py-16 bg-white border-t border-b border-slate-200/80">
      <div className="page-container">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200/80 px-3 py-1 text-xs font-semibold text-indigo-700 mb-3">
            Built for Real-World Accuracy &amp; Workflow Speed
          </span>
          <h2 className="text-3xl font-bold text-slate-900 mb-3">
            How Translator Max Compares
          </h2>
          <p className="text-base sm:text-lg text-slate-600">
            Everything you expect from a modern AI translator—plus free tone control, context disambiguation, document formatting, and custom translators in one workspace.
          </p>
        </div>

        {/* Mobile card comparison (<md) so DeepL and Google Translate columns are never clipped */}
        <div className="md:hidden space-y-3">
          {ROWS.map((row) => (
            <div
              key={row.feature}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
            >
              <div className="font-semibold text-sm text-slate-900 mb-3 pb-2 border-b border-slate-100">
                {row.feature}
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-3 rounded-lg bg-indigo-50/70 px-3 py-2">
                  <span className="font-bold text-indigo-700">Translator Max</span>
                  <CellValue value={row.translatorMax} highlight />
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-1">
                  <span className="font-medium text-slate-600">DeepL</span>
                  <CellValue value={row.deepl} />
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-1">
                  <span className="font-medium text-slate-600">Google Translate</span>
                  <CellValue value={row.googleTranslate} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop & tablet table comparison (md+) */}
        <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 shadow-xs">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="py-4 px-5 font-semibold text-slate-700">Capability</th>
                <th className="py-4 px-5 font-bold text-indigo-700 bg-indigo-50/60">
                  Translator Max
                </th>
                <th className="py-4 px-5 font-semibold text-slate-600">DeepL</th>
                <th className="py-4 px-5 font-semibold text-slate-600">Google Translate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-3.5 px-5 font-medium text-slate-900">{row.feature}</td>
                  <td className="py-3.5 px-5 bg-indigo-50/30">
                    <CellValue value={row.translatorMax} highlight />
                  </td>
                  <td className="py-3.5 px-5">
                    <CellValue value={row.deepl} />
                  </td>
                  <td className="py-3.5 px-5">
                    <CellValue value={row.googleTranslate} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm">
          <Link
            href="/file/ai-pdf-translator"
            className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:text-indigo-700"
          >
            Try AI PDF Translator
            <ArrowRight size={15} />
          </Link>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <Link
            href="/create"
            className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:text-indigo-700"
          >
            Create a Custom AI Translator
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
