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
      className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-gradient-to-r from-gold-50/80 to-gold-100/80 border border-gold-200 rounded-xl text-sm ${className}`.trim()}
    >
      <div className="flex items-center gap-2 text-gold-900 font-medium">
        <Sparkles size={16} className="text-gold-600 shrink-0" />
        <span>{t('proCta.inline')}</span>
      </div>
      <button
        type="button"
        onClick={handleClick}
        className="pro-gold-cta shrink-0 px-3.5 py-1.5 font-medium text-xs rounded-lg transition-colors"
      >
        {t('proCta.upgrade')}
      </button>
    </div>
  );
}
