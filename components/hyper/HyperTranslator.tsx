'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw, Send } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { TranslatorI18nProvider, useTranslatorI18n } from '../translator/TranslatorI18nProvider';
import { TranslatorLocale, DEFAULT_TRANSLATOR_LOCALE } from '../../lib/translatorLocalesCore';
import { getTranslatorMessages } from '../../lib/translatorI18n';
import { getHyperTranslatorMessages, mergeHyperInto } from '../../lib/hyperTranslatorI18n';

/**
 * Hyper Translator runs many model calls per press, so free usage is capped per
 * calendar day. The counter is persisted (it used to live only in memory, so a
 * reload silently reset it) and the cap is generous: 10 runs a day covers
 * ordinary use, while a verified email removes it entirely.
 */
const HYPER_DAILY_LIMIT = 10;
const HYPER_USES_KEY = 'hyperTranslatorDailyUses';

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readHyperUses(): number {
  try {
    const raw = localStorage.getItem(HYPER_USES_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { day?: string; count?: number };
    return parsed.day === todayKey() ? Math.max(0, Number(parsed.count) || 0) : 0;
  } catch {
    return 0;
  }
}

function writeHyperUses(count: number) {
  try {
    localStorage.setItem(HYPER_USES_KEY, JSON.stringify({ day: todayKey(), count }));
  } catch {
    // private mode / storage disabled — the in-memory count still applies
  }
}

interface TranslationResult {
  text: string;
  time: number;
}

interface LogItem {
  message: string;
  isError: boolean;
}

type HyperTranslatorProps = {
  locale?: TranslatorLocale;
};

function HyperTranslatorInner() {
  const { user, isVerifiedUser, reloadUser, resendVerificationEmail } = useAuth();
  const { t, get } = useTranslatorI18n();
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [endLang, setEndLang] = useState('en');
  const [translateTimes, setTranslateTimes] = useState(20);
  const [isTranslating, setIsTranslating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [hyperClickCount, setHyperClickCount] = useState(0);

  useEffect(() => {
    setHyperClickCount(readHyperUses());
  }, []);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  type InfoItem = { title: string; body: string };
  const overviewItems = get<InfoItem[]>('hyperTranslator.info.overview') || [];
  const nextItems = get<InfoItem[]>('hyperTranslator.info.next') || [];

  // Language weight configuration
  const LANG_WEIGHTS: Record<string, number> = {
    'ar': 5, 'th': 5, 'vi': 5, 'hi': 5, 'bn': 5, 'id': 5, 'uk': 5, 'bg': 5,
    'hu': 5, 'fi': 5, 'tr': 4, 'cs': 3, 'sk': 3, 'ro': 3, 'sv': 3, 'no': 3,
    'da': 3, 'pl': 3, 'nl': 3, 'el': 3, 'he': 3, 'zh': 1, 'zh-cn': 1,
    'zh-tw': 1, 'ja': 1, 'ko': 1, 'de': 1, 'fr': 1, 'es': 1, 'ru': 1,
    'pt': 1, 'it': 1, 'en': 1, 'ur': 1, 'sw': 1, 'mar': 1, 'te': 1, 'ta': 1
  };

  const LANG_NAMES: Record<string, string> = {
    'ar': 'Arabic', 'th': 'Thai', 'vi': 'Vietnamese', 'hi': 'Hindi', 'bn': 'Bengali',
    'id': 'Indonesian', 'uk': 'Ukrainian', 'bg': 'Bulgarian', 'hu': 'Hungarian',
    'fi': 'Finnish', 'tr': 'Turkish', 'cs': 'Czech', 'sk': 'Slovak', 'ro': 'Romanian',
    'sv': 'Swedish', 'no': 'Norwegian', 'da': 'Danish', 'pl': 'Polish', 'nl': 'Dutch',
    'el': 'Greek', 'he': 'Hebrew', 'zh': 'Chinese (Simplified)', 'zh-cn': 'Chinese (Simplified)',
    'zh-tw': 'Chinese (Traditional)', 'ja': 'Japanese', 'ko': 'Korean', 'de': 'German',
    'fr': 'French', 'es': 'Spanish', 'ru': 'Russian', 'pt': 'Portuguese', 'it': 'Italian',
    'en': 'English', 'ur': 'Urdu', 'sw': 'Swahili', 'mar': 'Marathi', 'te': 'Telugu',
    'ta': 'Tamil', 'auto': 'Auto-detected'
  };

  const SUPPORTED_LANGS = Object.keys(LANG_WEIGHTS);

  // Load and track hyper translator usage
  useEffect(() => {
    const stored = localStorage.getItem('hyperTranslatorClicks');
    if (stored) {
      setHyperClickCount(parseInt(stored, 10));
    }
  }, []);

  // Tick down the resend cooldown once per second while it is active.
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((seconds) => (seconds <= 1 ? 0 : seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleCheckVerification = useCallback(async () => {
    setCheckingVerification(true);
    setVerificationMessage(null);
    const verified = await reloadUser();
    setCheckingVerification(false);
    if (verified) {
      setVerificationMessage('Email verified — you can keep using Hyper Translator now.');
    } else {
      setVerificationMessage('Still unverified. Please check your inbox and click the link.');
    }
  }, [reloadUser]);

  const handleResendVerification = useCallback(async () => {
    if (resendCooldown > 0 || resendingEmail) return;
    setResendingEmail(true);
    setVerificationMessage(null);
    const result = await resendVerificationEmail();
    setResendingEmail(false);
    if (result.ok) {
      setResendCooldown(60);
      setVerificationMessage('Verification email sent. Check your inbox.');
    } else {
      setVerificationMessage("We couldn't send the email just now. Please try again shortly.");
    }
  }, [resendCooldown, resendingEmail, resendVerificationEmail]);

  const getLanguageName = (langCode: string): string => {
    return LANG_NAMES[langCode] || langCode;
  };

  const getWeightedRandomLang = (): string => {
    const totalWeight = Object.values(LANG_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
    let random = Math.random() * totalWeight;
    
    for (const [lang, weight] of Object.entries(LANG_WEIGHTS)) {
      random -= weight;
      if (random <= 0) {
        return lang;
      }
    }
    
    return SUPPORTED_LANGS[0];
  };

  const translate = async (text: string, sourceLang: string, targetLang: string, retries = 3): Promise<TranslationResult> => {
    return new Promise((resolve, reject) => {
      const attempt = (attemptCount: number) => {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
        const startTime = Date.now();
        const xmlHttp = new XMLHttpRequest();

        xmlHttp.timeout = 10000;

        xmlHttp.onload = function() {
          if (xmlHttp.status === 200) {
            try {
              const responseTime = Date.now() - startTime;
              const result = JSON.parse(xmlHttp.responseText);
              const translatedText = result[0][0][0];
              resolve({ text: translatedText, time: responseTime });
            } catch (e) {
              reject(new Error('Parse error: ' + (e as Error).message));
            }
          } else {
            reject(new Error(`HTTP ${xmlHttp.status}: ${xmlHttp.statusText}`));
          }
        };

        xmlHttp.onerror = function() {
          if (attemptCount < retries) {
            setTimeout(() => attempt(attemptCount + 1), 1000 * attemptCount);
          } else {
            reject(new Error('Network error'));
          }
        };

        xmlHttp.ontimeout = function() {
          if (attemptCount < retries) {
            setTimeout(() => attempt(attemptCount + 1), 1000 * attemptCount);
          } else {
            reject(new Error('Request timeout'));
          }
        };

        xmlHttp.open('GET', url, true);
        xmlHttp.send(null);
      };

      attempt(0);
    });
  };

  const addLog = (message: string, isError = false) => {
    setLogs(prev => [...prev, { message, isError }]);
  };

  const clearLog = () => {
    setLogs([]);
  };

  const updateProgress = (percentage: number, message: string) => {
    setProgress(percentage);
    setStatusText(message);
  };

  const copyResult = () => {
    if (!outputText) {
      return;
    }

    navigator.clipboard.writeText(outputText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const startTranslation = async () => {
    if (isTranslating) return;

    // Check if user is blocked due to usage limit. Only verified members get
    // unlimited Hyper Translator usage; guests and unverified accounts share
    // the same 3-use cap.
    if (!isVerifiedUser && hyperClickCount >= HYPER_DAILY_LIMIT) {
      alert(
        user
          ? `You have used Hyper Translator ${HYPER_DAILY_LIMIT} times today. Verify your email (${user.email}) to keep going.`
          : `You have used Hyper Translator ${HYPER_DAILY_LIMIT} times today. Come back tomorrow, or sign in with a verified email for unlimited use.`
      );
      return;
    }

    const text = inputText.trim();
    const startLang = 'auto';
    const times = parseInt(translateTimes.toString());

    if (!text) {
      alert(t('hyperTranslator.alerts.missingText'));
      return;
    }

    if (!endLang) {
      alert(t('hyperTranslator.alerts.missingLanguage'));
      return;
    }

    if (times < 1 || times > 20) {
      alert(t('hyperTranslator.alerts.stepsRange'));
      return;
    }

    // Track usage for everyone without verified-member status.
    if (!isVerifiedUser) {
      const newCount = hyperClickCount + 1;
      setHyperClickCount(newCount);
      writeHyperUses(newCount);
    }

    setIsTranslating(true);
    setShowProgress(true);
    clearLog();
    setOutputText('');

    let currentText = text;
    let currentLang = startLang;

    try {
      for (let i = 0; i < times; i++) {
        const randomLang = getWeightedRandomLang();
        const languageName = getLanguageName(randomLang);
        const fromName = getLanguageName(currentLang);

        updateProgress(
          (i / times) * 100,
          t('hyperTranslator.progress.step', {
            current: i + 1,
            total: times,
            language: languageName,
          })
        );
        addLog(
          t('hyperTranslator.logs.step', {
            step: i + 1,
            from: fromName,
            to: languageName,
          })
        );

        try {
          const result = await translate(currentText, currentLang, randomLang);
          currentText = result.text;
          currentLang = randomLang;
          const snippet = `${currentText.substring(0, 100)}${currentText.length > 100 ? '...' : ''}`;
          addLog(t('hyperTranslator.logs.result', { snippet }));
        } catch (error) {
          addLog(
            t('hyperTranslator.logs.error', {
              step: i + 1,
              message: (error as Error).message,
            }),
            true
          );
          throw error;
        }
      }

      updateProgress(95, t('hyperTranslator.progress.final', { language: getLanguageName(endLang) }));
      addLog(
        t('hyperTranslator.progress.finalStep', {
          from: getLanguageName(currentLang),
          to: getLanguageName(endLang),
        })
      );

      const finalResult = await translate(currentText, currentLang, endLang);
      currentText = finalResult.text;
      setOutputText(currentText);

      updateProgress(100, t('hyperTranslator.progress.complete'));
      addLog(t('hyperTranslator.logs.success'));

      setTimeout(() => {
        setShowProgress(false);
      }, 2000);

    } catch (error) {
      const message = t('hyperTranslator.progress.failed', { message: (error as Error).message });
      updateProgress(0, message);
      addLog(message, true);
      alert(message);
    } finally {
      setIsTranslating(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-slate-200 p-6">
      <h3 className="text-xl font-bold text-slate-900 mb-6">{t('hyperTranslator.title')}</h3>
      
      {/* Warning for guests and unverified users after 3+ uses */}
      {!isVerifiedUser && hyperClickCount >= HYPER_DAILY_LIMIT && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <div className="flex items-start gap-3">
            <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{t('hyperTranslator.usageWarningTitle')}</p>
              <p className="mt-1 text-sm">
                {user
                  ? `Please verify your email (${user.email}) to continue using Hyper Translator.`
                  : t('hyperTranslator.usageWarningBody')}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCheckVerification}
                  disabled={checkingVerification}
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw
                    size={14}
                    className={checkingVerification ? 'animate-spin' : undefined}
                    aria-hidden="true"
                  />
                  {checkingVerification ? 'Checking…' : 'Check Verification'}
                </button>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resendCooldown > 0 || resendingEmail}
                  className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send size={14} aria-hidden="true" />
                  {resendingEmail
                    ? 'Sending…'
                    : resendCooldown > 0
                      ? `Resend Verification Email (${resendCooldown}s)`
                      : 'Resend Verification Email'}
                </button>
              </div>

              {verificationMessage ? (
                <p className="mt-2 text-xs text-amber-800">{verificationMessage}</p>
              ) : null}
            </div>
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div>
          <h4 className="text-lg font-medium text-slate-700 mb-3">{t('hyperTranslator.fields.original')}</h4>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={t('hyperTranslator.placeholders.input')}
            className="w-full h-64 p-4 border-2 border-slate-300 rounded-lg resize-none focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
        
        <div>
          <h4 className="text-lg font-medium text-slate-700 mb-3">{t('hyperTranslator.fields.result')}</h4>
          <div className="relative">
            <textarea
              value={outputText}
              readOnly
              placeholder={t('hyperTranslator.placeholders.output')}
              className="w-full h-64 p-4 border-2 border-slate-300 rounded-lg resize-none bg-slate-50"
            />
            <button
              onClick={copyResult}
              disabled={!outputText}
              className="absolute bottom-3 right-3 p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              title={t('hyperTranslator.buttons.copyTitle')}
            >
              {copied ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-center mb-6">
        <div className="relative group">
            <button
              onClick={startTranslation}
              disabled={isTranslating || (!isVerifiedUser && hyperClickCount >= HYPER_DAILY_LIMIT)}
              className="px-8 py-3 bg-indigo-500 text-white font-semibold rounded-lg hover:bg-indigo-600 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed"
            >
            {isTranslating ? t('hyperTranslator.buttons.working') : t('hyperTranslator.buttons.start')}
          </button>
          {!isVerifiedUser && hyperClickCount >= HYPER_DAILY_LIMIT && (
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-1 bg-slate-800 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none">
              {t('hyperTranslator.withheldTooltip')}
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1">
                <div className="border-4 border-transparent border-t-gray-800"></div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">{t('hyperTranslator.fields.steps')}</label>
          <input
            type="number"
            value={translateTimes}
            onChange={(e) => setTranslateTimes(parseInt(e.target.value) || 1)}
            min="1"
            max="20"
            className="w-full p-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">{t('hyperTranslator.fields.language')}</label>
          <select
            value={endLang}
            onChange={(e) => setEndLang(e.target.value)}
            className="w-full p-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
          >
            <option value="en">English</option>
            <option value="zh-cn">Chinese (Simplified)</option>
            <option value="hi">Hindi</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="ar">Arabic</option>
            <option value="bn">Bengali</option>
            <option value="ru">Russian</option>
            <option value="pt">Portuguese</option>
            <option value="ur">Urdu</option>
            <option value="id">Indonesian</option>
            <option value="de">German</option>
            <option value="ja">Japanese</option>
            <option value="sw">Swahili</option>
            <option value="mar">Marathi</option>
            <option value="te">Telugu</option>
            <option value="tr">Turkish</option>
            <option value="ta">Tamil</option>
            <option value="vi">Vietnamese</option>
            <option value="ko">Korean</option>
            <option value="th">Thai</option>
            <option value="it">Italian</option>
            <option value="pl">Polish</option>
            <option value="nl">Dutch</option>
            <option value="uk">Ukrainian</option>
            <option value="zh-tw">Chinese (Traditional)</option>
            <option value="el">Greek</option>
            <option value="cs">Czech</option>
            <option value="ro">Romanian</option>
            <option value="hu">Hungarian</option>
            <option value="sv">Swedish</option>
            <option value="no">Norwegian</option>
            <option value="da">Danish</option>
            <option value="fi">Finnish</option>
            <option value="bg">Bulgarian</option>
            <option value="sk">Slovak</option>
            <option value="he">Hebrew</option>
          </select>
        </div>
      </div>

      {showProgress && (
        <div className="mb-6">
          <div className="w-full h-8 bg-slate-200 rounded-lg overflow-hidden mb-3">
            <div 
              className="h-full bg-indigo-600 flex items-center justify-center text-white font-semibold transition-all duration-300"
              style={{ width: `${progress}%` }}
            >
              {Math.round(progress)}%
            </div>
          </div>
          <div className="text-center text-slate-600 text-sm">{statusText}</div>
        </div>
      )}

      {logs.length > 0 && (
        <div className="max-h-48 overflow-y-auto bg-slate-50 border border-slate-200 rounded-lg p-4">
          {logs.map((log, index) => (
            <div
              key={index}
              className={`p-2 mb-1 text-sm border-l-3 ${log.isError ? 'border-red-500 bg-red-50 text-red-700' : 'border-indigo-500 bg-white'}`}
              style={{ borderLeftWidth: '3px' }}
            >
              {log.message}
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 p-4 bg-indigo-50 rounded-lg">
        <h4 className="font-semibold text-slate-900 mb-3">{t('hyperTranslator.info.overviewTitle')}</h4>
        <div className="text-sm text-slate-700 space-y-2">
          {overviewItems.map((item, index) => (
            <p key={`${item.title}-${index}`}>
              <strong>{item.title}</strong> {item.body}
            </p>
          ))}
        </div>
      </div>
      
      <div className="mt-6 p-4 bg-slate-50 border border-slate-200 rounded-lg">
        <h4 className="font-semibold text-slate-900 mb-3">{t('hyperTranslator.info.nextTitle')}</h4>
        <div className="text-sm text-slate-700 space-y-2">
          {nextItems.map((item, index) => (
            <p key={`${item.title}-${index}`}>
              <strong>{item.title}</strong> {item.body}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};

const HyperTranslator: React.FC<HyperTranslatorProps> = ({ locale }) => {
  const effectiveLocale = useMemo<TranslatorLocale>(() => (locale ?? DEFAULT_TRANSLATOR_LOCALE), [locale]);
  const [messages, setMessages] = useState<Record<string, any> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setMessages(null);
    setError(null);
    (async () => {
      try {
        const core = await getTranslatorMessages(effectiveLocale);
        const hyper = await getHyperTranslatorMessages(effectiveLocale);
        const merged = mergeHyperInto(core, hyper);
        if (mounted) setMessages(merged);
      } catch (e) {
        if (mounted) setError((e as Error).message);
      }
    })();
    return () => { mounted = false; };
  }, [effectiveLocale]);

  if (error) {
    return <div className="text-red-600">Failed to load messages: {error}</div>;
  }

  if (!messages) {
    return <div className="text-slate-500">Loading…</div>;
  }

  return (
    <TranslatorI18nProvider locale={effectiveLocale} messages={messages}>
      <HyperTranslatorInner />
    </TranslatorI18nProvider>
  );
};

export default HyperTranslator;
