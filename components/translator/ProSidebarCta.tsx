'use client';

import React, { useEffect } from 'react';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { useTranslatorI18n } from './TranslatorI18nProvider';
import { track } from '../../utils/analytics';

export default function ProSidebarCta() {
  const { t } = useTranslatorI18n();
  const { isPro, openPricingModal } = useSubscription();

  useEffect(() => {
    if (!isPro) {
      track('pro_cta_view', { placement: 'translator_sidebar' });
    }
  }, [isPro]);

  if (isPro) return null;

  const handleClick = () => {
    track('pro_cta_click', { placement: 'translator_sidebar' });
    openPricingModal();
  };

  return (
    <div className="mb-4 rounded-xl border border-gold-200 bg-gold-50/60 p-4">
      <h3 className="text-sm font-semibold text-gold-900">
        {t('proCta.sidebarTitle')}
      </h3>
      <p className="mt-1.5 text-xs text-gold-800/80 leading-relaxed">
        {t('proCta.sidebarBody')}
      </p>
      <button
        type="button"
        onClick={handleClick}
        className="pro-gold-cta mt-3.5 inline-flex w-full items-center justify-center rounded-lg px-3 py-2 text-xs font-semibold transition-all active:scale-[0.99]"
      >
        {t('proCta.upgrade')}
      </button>
    </div>
  );
}
