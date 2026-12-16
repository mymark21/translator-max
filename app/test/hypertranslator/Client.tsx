'use client';

import React, { useMemo, useState } from 'react';
import HyperTranslator from '../../../components/hyper/HyperTranslator';
import hyperLocales from '../../../data/ui-locales-hyper.json';

export default function ClientHyperTranslatorTest() {
  const availableLocales = useMemo(() => Object.keys(hyperLocales) as string[], []);
  const [locale, setLocale] = useState<string>('en');

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <label htmlFor="locale" className="text-sm text-slate-700">Locale:</label>
        <select
          id="locale"
          value={locale}
          onChange={(e) => setLocale(e.target.value)}
          className="border rounded px-3 py-2 text-sm"
        >
          {availableLocales.map((loc) => (
            <option key={loc} value={loc}>{loc}</option>
          ))}
        </select>
        <span className="text-xs text-slate-500">Switch to preview messages</span>
      </div>
      <HyperTranslator locale={locale as any} />
    </div>
  );
}

