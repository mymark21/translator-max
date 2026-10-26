'use client';

import React, { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { useTranslatorI18n } from '../translator/TranslatorI18nProvider';
import { track } from '../../utils/analytics';

interface Props {
  placement: string;
  className?: string;
}

export default function ProInlineCta({ placement, className = '' }: Props): JSX.Element | null {
  const { isPro, openPricingModal } = useSubscription();
  const { t } = useTranslatorI18n();

  useEffect(() => {
    if (!isPro) {
      track('pro_cta_view', { placement });
    }
  }, [isPro, placement]);

  if (isPro) {
    return null;
  }

  const handleClick = () => {
    track('pro_cta_click', { placement });
    openPricingModal();
  };

  return (
    <div
      className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-gradient-to-r from-indigo-50/80 to-blue-50/80 border border-indigo-100 rounded-xl text-sm ${className}`.trim()}
    >
      <div className="flex items-center gap-2 text-slate-700 font-medium">
        <Sparkles size={16} className="text-indigo-600 shrink-0" />
        <span>{t('proCta.inline')}</span>
      </div>
      <button
        type="button"
        onClick={handleClick}
        className="shrink-0 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-medium text-xs rounded-lg transition-colors shadow-sm"
      >
        {t('proCta.upgrade')}
      </button>
    </div>
  );
}
