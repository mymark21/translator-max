'use client';

import { createContext, useCallback, useContext, useMemo, ReactNode } from 'react';
import { TranslatorLocale } from '../../lib/translatorLocalesCore';

type TranslatorMessages = Record<string, any>;

interface TranslatorI18nProviderProps {
  locale: TranslatorLocale;
  messages: TranslatorMessages;
  children: ReactNode;
}

interface TranslatorI18nContextValue {
  locale: TranslatorLocale;
  messages: TranslatorMessages;
}

const TranslatorI18nContext = createContext<TranslatorI18nContextValue | null>(null);

function getNestedValue(messages: TranslatorMessages, key: string): any {
  return key.split('.').reduce((acc: any, segment: string) => {
    if (acc && typeof acc === 'object' && segment in acc) {
      return acc[segment];
    }
    return undefined;
  }, messages);
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{\{(.*?)\}\}/g, (_, token) => {
    const trimmed = token.trim();
    return Object.prototype.hasOwnProperty.call(vars, trimmed) ? String(vars[trimmed]) : '';
  });
}

export function TranslatorI18nProvider({ locale, messages, children }: TranslatorI18nProviderProps) {
  const value = useMemo(() => ({ locale, messages }), [locale, messages]);
  return (
    <TranslatorI18nContext.Provider value={value}>
      {children}
    </TranslatorI18nContext.Provider>
  );
}

/**
 * Non-throwing variant: returns null when no provider is mounted.
 * Call this instead of wrapping `useTranslatorI18n` in try/catch — a hook
 * must be called unconditionally on every render.
 */
export function useOptionalTranslatorI18n() {
  const context = useContext(TranslatorI18nContext);
  const messages = context?.messages;

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      if (!messages) return key;
      const value = getNestedValue(messages, key);
      return typeof value === 'string' ? interpolate(value, vars) : key;
    },
    [messages],
  );

  const get = useCallback(
    <T = unknown>(key: string): T | undefined => {
      return messages ? (getNestedValue(messages, key) as T | undefined) : undefined;
    },
    [messages],
  );

  if (!context) return null;

  return {
    locale: context.locale,
    t,
    get,
  };
}

export function useTranslatorI18n() {
  const context = useContext(TranslatorI18nContext);

  if (!context) {
    throw new Error('useTranslatorI18n must be used within a TranslatorI18nProvider');
  }

  const t = useCallback((key: string, vars?: Record<string, string | number>) => {
    const value = getNestedValue(context.messages, key);
    if (typeof value === 'string') {
      return interpolate(value, vars);
    }
    return key;
  }, [context.messages]);

  const get = useCallback(<T = unknown>(key: string): T | undefined => {
    return getNestedValue(context.messages, key) as T | undefined;
  }, [context.messages]);

  return {
    locale: context.locale,
    t,
    get,
  };
}
