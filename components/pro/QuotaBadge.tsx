'use client';

import React from 'react';
import { useTranslatorI18n } from '../translator/TranslatorI18nProvider';

interface Props {
  remaining: number | null;
  limit: number;
  isPro: boolean;
  onClick?: () => void;
  className?: string;
}

export default function QuotaBadge({
  remaining,
  limit,
  isPro,
  onClick,
  className = '',
}: Props): JSX.Element | null {
  const { t } = useTranslatorI18n();

  if (remaining === null) {
    return null;
  }

  const label = t('quota.remainingHour', { remaining, limit });

  const colorClasses = isPro
    ? 'bg-indigo-50 text-indigo-700 border-indigo-200' +
      (onClick ? ' hover:bg-indigo-100 hover:border-indigo-300 cursor-pointer' : '')
    : 'bg-slate-100 text-slate-700 border-slate-200' +
      (onClick ? ' hover:bg-slate-200 hover:border-slate-300 cursor-pointer' : '');

  const baseClasses = `inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full border transition-colors ${colorClasses} ${className}`.trim();

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={baseClasses}
        title={label}
      >
        {label}
      </button>
    );
  }

  return (
    <span className={baseClasses}>
      {label}
    </span>
  );
}
