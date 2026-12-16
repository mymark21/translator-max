import React from 'react';
import { AlertCircle, AlertTriangle, Info, Sparkles, X } from 'lucide-react';
import { cn } from './cn';

export type NoticeVariant = 'error' | 'warning' | 'info' | 'pro';

export interface NoticeBannerProps {
  variant?: NoticeVariant;
  title?: React.ReactNode;
  /** Body content. */
  children?: React.ReactNode;
  /** Optional action slot, e.g. a Retry or Upgrade button. */
  action?: React.ReactNode;
  /** Show a dismiss button when provided. */
  onDismiss?: () => void;
  dismissLabel?: string;
  className?: string;
}

const VARIANT_STYLES: Record<
  NoticeVariant,
  { container: string; icon: string; title: string; body: string; dismiss: string }
> = {
  error: {
    container: 'border-red-200 bg-red-50 text-red-800',
    icon: 'text-red-600',
    title: 'text-red-900',
    body: 'text-red-800',
    dismiss: 'text-red-500 hover:bg-red-100 hover:text-red-700',
  },
  warning: {
    container: 'border-amber-200 bg-amber-50 text-amber-900',
    icon: 'text-amber-600',
    title: 'text-amber-950',
    body: 'text-amber-900',
    dismiss: 'text-amber-600 hover:bg-amber-100 hover:text-amber-800',
  },
  info: {
    container: 'border-slate-200 bg-slate-50 text-slate-700',
    icon: 'text-slate-500',
    title: 'text-slate-900',
    body: 'text-slate-700',
    dismiss: 'text-slate-500 hover:bg-slate-200 hover:text-slate-700',
  },
  pro: {
    container: 'border-gold-300/70 bg-gradient-to-r from-gold-50 to-gold-100 text-gold-900',
    icon: 'text-gold-600',
    title: 'text-gold-900',
    body: 'text-gold-800',
    dismiss: 'text-gold-600 hover:bg-gold-200/70 hover:text-gold-800',
  },
};

const ICONS: Record<NoticeVariant, React.ComponentType<{ className?: string }>> = {
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
  pro: Sparkles,
};

export function NoticeBanner({
  variant = 'info',
  title,
  children,
  action,
  onDismiss,
  dismissLabel = 'Dismiss',
  className,
}: NoticeBannerProps) {
  const styles = VARIANT_STYLES[variant];
  const Icon = ICONS[variant];

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm',
        styles.container,
        className,
      )}
    >
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', styles.icon)} aria-hidden />
      <div className="min-w-0 flex-1">
        {title ? <div className={cn('font-semibold leading-5', styles.title)}>{title}</div> : null}
        {children ? (
          <div className={cn('leading-5', Boolean(title) && 'mt-0.5', styles.body)}>{children}</div>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-1.5">{action}</div> : null}
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          className={cn(
            'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-150',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30',
            styles.dismiss,
          )}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export default NoticeBanner;
