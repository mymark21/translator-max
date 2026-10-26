'use client';

import React, { useEffect } from 'react';
import { X, Clock } from 'lucide-react';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { useTranslatorI18n } from '../translator/TranslatorI18nProvider';
import { track } from '../../utils/analytics';

export type ProWallVariant = 'longText' | 'hourly' | 'monthly' | 'proHourly';

interface Props {
  open: boolean;
  variant: ProWallVariant;
  onClose: () => void;
  resetAt?: string | null;
  monthlyLimit?: number;
}

interface ContentProps {
  variant: ProWallVariant;
  onClose: () => void;
  resetAt?: string | null;
  monthlyLimit?: number;
}

function ProUpsellModalContent({
  variant,
  onClose,
  resetAt,
  monthlyLimit,
}: ContentProps) {
  const { openPricingModal } = useSubscription();
  const { t } = useTranslatorI18n();

  useEffect(() => {
    track('pro_cta_view', { placement: 'upsell_modal', variant });
  }, [variant]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleCtaClick = () => {
    track('pro_cta_click', { placement: 'upsell_modal', variant });
    openPricingModal();
    onClose();
  };

  let formattedResetTime: string | null = null;
  if (resetAt) {
    try {
      const d = new Date(resetAt);
      if (!isNaN(d.getTime())) {
        formattedResetTime = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    } catch {}
  }

  const titleKey = `proUpsell.${variant}.title`;
  const bodyKey = `proUpsell.${variant}.body`;
  const title = t(titleKey);
  const body = t(bodyKey, {
    resetAt: formattedResetTime || resetAt || '',
    limit: monthlyLimit ?? '',
  });

  const showUpgradeCta = variant === 'longText' || variant === 'hourly';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pro-upsell-title"
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 overflow-hidden border border-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <h3 id="pro-upsell-title" className="text-lg font-bold text-slate-900 pr-8">
          {title}
        </h3>

        <div className="mt-3 text-sm text-slate-600 leading-relaxed space-y-2">
          <p>{body}</p>
          {(variant === 'proHourly' || variant === 'monthly') && resetAt && (
            <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-center gap-2">
              <Clock size={16} className="text-slate-400 shrink-0" />
              <span>{formattedResetTime || resetAt}</span>
            </div>
          )}
        </div>

        {showUpgradeCta ? (
          <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors text-center"
            >
              {t('proUpsell.dismiss')}
            </button>
            <button
              type="button"
              onClick={handleCtaClick}
              className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl transition-colors shadow-sm text-center"
            >
              {t('proUpsell.cta')}
            </button>
          </div>
        ) : (
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors text-center"
            >
              {t('proUpsell.dismiss')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProUpsellModal({
  open,
  variant,
  onClose,
  resetAt,
  monthlyLimit,
}: Props): JSX.Element | null {
  if (!open) {
    return null;
  }

  return (
    <ProUpsellModalContent
      variant={variant}
      onClose={onClose}
      resetAt={resetAt}
      monthlyLimit={monthlyLimit}
    />
  );
}
