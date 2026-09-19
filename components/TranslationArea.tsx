'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { performTranslation, performCustomTranslation } from '../utils/translationUtils';
import { useAuth } from '../contexts/AuthContext';
import { canSubmit, recordSubmit } from '../utils/rateLimit';
import LoginButton from '../components/auth/LoginButton';
import { useTranslatorI18n } from './translator/TranslatorI18nProvider';
import CommentNudgeBanner from './CommentNudgeBanner';
import TranslatorRating from './TranslatorRating';
import { scrollToCommentSection, useCommentNudge } from '../utils/useCommentNudge';

interface TranslationAreaProps {
  translatorId?: string;
  customRules?: string;
  enableCommentNudge?: boolean;
}

const TranslationArea: React.FC<TranslationAreaProps> = ({
  translatorId,
  customRules,
  enableCommentNudge = false,
}) => {
  const { user, isVerifiedUser } = useAuth();
  const { t } = useTranslatorI18n();
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [ratingResetKey, setRatingResetKey] = useState(0);
  const MAX_CHARS = 1500;
  const {
    burstKey,
    hideCommentNudge,
    isCommentNudgeVisible,
    maybeShowCommentNudge,
  } = useCommentNudge({
    enabled: enableCommentNudge,
  });

  // Persist input text per translator to localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`translatorMax:input:${translatorId}`);
      if (saved) {
        setInputText(saved);
      }
    } catch (e) {
      // ignore storage read errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [translatorId]);

  useEffect(() => {
    try {
      if (inputText) {
        localStorage.setItem(`translatorMax:input:${translatorId}`, inputText);
      } else {
        localStorage.removeItem(`translatorMax:input:${translatorId}`);
      }
    } catch (e) {
      // ignore storage write errors
    }
  }, [inputText, translatorId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    if (text.length > MAX_CHARS) {
      setInputText(text.slice(0, MAX_CHARS));
    } else {
      setInputText(text);
    }
  };

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    
    const maxPerHour = isVerifiedUser ? 30 : 3;

    if (!canSubmit('translate', maxPerHour)) {
      const quotaKey = isVerifiedUser ? 'quotaSignedIn' : 'quotaGuest';
      setErrorKey(quotaKey);
      setErrorMessage(t(`translationArea.errors.${quotaKey}`));
      return;
    }

    setIsTranslating(true);
    hideCommentNudge();
    setRatingResetKey((current) => current + 1);
    setTranslatedText('');
    setErrorKey(null);
    setErrorMessage(null);

    try {
      let result;
      if (customRules) {
        result = await performCustomTranslation(inputText, customRules, (chunk) => {
          setTranslatedText(prev => prev + chunk);
        });
      } else {
        result = await performTranslation(
          inputText,
          translatorId!,
          (chunk) => {
            setTranslatedText(prev => prev + chunk);
          }
        );
      }

      recordSubmit('translate');

      // 异步写入翻译日志，不阻塞用户操作
      fetch('https://translator-api.tangchijin.workers.dev/api/translation-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          translator_id: translatorId,
          input_text: inputText,
          output_text: result.translated,
          email: user?.email || null,
        }),
      }).catch(() => {}); // 静默失败，不影响用户

      if (result.translated.includes('Translation failed')) {
        setErrorKey(null);
        setErrorMessage(result.translated);
      } else if (result.translated.trim()) {
        maybeShowCommentNudge();
      }
    } catch (error) {
      console.error('Translation error:', error);
      setErrorKey('unexpected');
      setErrorMessage(t('translationArea.errors.unexpected'));
    } finally {
      setIsTranslating(false);
    }
  };

  const handleCopy = () => {
    if (!translatedText) return;
    navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClearInput = () => {
    setInputText('');
    setTranslatedText('');
    setRatingResetKey((current) => current + 1);
    setErrorKey(null);
    setErrorMessage(null);
    hideCommentNudge();
    try {
      localStorage.removeItem(`translatorMax:input:${translatorId}`);
    } catch (e) {
      // ignore
    }
  };

  // SVG Icons
  const ClearIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );

  const CopyIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );

  const CheckIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20,6 9,17 4,12" />
    </svg>
  );

  const showLoginPrompt = !user && errorKey === 'quotaGuest';
  const showVerifyPrompt = !!user && !isVerifiedUser && errorKey === 'quotaGuest';

  return (
    <div id="translator" className="bg-white rounded-lg shadow-lg border border-gray-200">
      {/* Main Translation Areas */}
      <div className="flex flex-col lg:flex-row min-h-[500px]">
        {/* Input Section */}
        <div className="flex-1 flex flex-col border-r-0 lg:border-r border-gray-200 relative">
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <span className="text-lg font-medium text-gray-700">{t('translationArea.labels.input')}</span>
          </div>

          <div className="flex-1 p-4 flex flex-col relative">
            <textarea
              id="inputText"
              value={inputText}
              onChange={handleInputChange}
              className="flex-1 w-full p-4 border-0 resize-none focus:outline-none text-lg leading-relaxed placeholder-gray-400"
              placeholder={t('translationArea.placeholders.input')}
              style={{ minHeight: '300px' }}
            />
            <div className="flex justify-between items-center mt-2 pt-2">
              <div className="text-sm text-gray-500">
                {t('translationArea.charCount', { count: inputText.length, max: MAX_CHARS })}
              </div>
              {inputText.length >= MAX_CHARS && (
                <span className="text-sm text-red-500">{t('translationArea.charLimitReached')}</span>
              )}
            </div>
            
            {/* Clear Button - Right Bottom Corner */}
            <button
              onClick={handleClearInput}
              disabled={!inputText}
              className="absolute bottom-4 right-4 w-12 h-12 bg-gray-400 bg-opacity-30 hover:bg-indigo-600 disabled:bg-gray-300 disabled:bg-opacity-50 text-gray-600 hover:text-white disabled:text-gray-400 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center group disabled:cursor-not-allowed"
              title={t('translationArea.clearAll')}
            >
              <ClearIcon />
              <span className="absolute bottom-14 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                {t('translationArea.clearTooltip')}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Action Bar (between input and output) */}
        <div className="p-4 border-t border-b border-gray-200 bg-gray-50 lg:hidden">
          <div className="flex justify-center">
            <button
              onClick={handleTranslate}
              disabled={isTranslating || !inputText.trim()}
              className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center space-x-2 font-medium"
            >
              {isTranslating ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  <span>{t('translationArea.buttons.working')}</span>
                </>
              ) : (
                <span>{t('translationArea.buttons.idle')}</span>
              )}
            </button>
          </div>
        </div>

        {/* Output Section */}
        <div className="flex-1 flex flex-col bg-gray-50 relative min-h-[400px] lg:min-h-0">
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <span className="text-lg font-medium text-gray-700">{t('translationArea.labels.output')}</span>
          </div>

          <div className="flex-1 p-4 relative min-h-[300px] lg:min-h-0">
            {errorMessage && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md flex flex-col items-start">
                <div className="flex items-start">
                  <AlertCircle size={20} className="text-red-500 mr-2 mt-0.5 flex-shrink-0" />
                  <p className="text-red-700">
                    {showVerifyPrompt
                      ? 'You have reached the translation limit for unverified accounts.'
                      : errorMessage}
                  </p>
                </div>
                
                {showLoginPrompt && (
                  <div className="mt-3 ml-7">
                    <p className="text-sm text-gray-600 mb-2">{t('translationArea.loginPrompt')}</p>
                    <LoginButton />
                  </div>
                )}

                {showVerifyPrompt && (
                  <div className="mt-3 ml-7 rounded-md border border-amber-200 bg-amber-50 px-3 py-2">
                    <p className="text-sm text-amber-800">
                      Your account is currently operating with guest privileges (3
                      translations/hour). Please verify your email (
                      <span className="font-medium break-all">{user?.email}</span>) to unlock full
                      member access (30 translations/hour).
                    </p>
                    <a
                      href="/profile"
                      className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 transition-colors mt-2.5"
                    >
                      Go to Profile to Verify &rarr;
                    </a>
                  </div>
                )}
              </div>
            )}

            <div className="h-full flex flex-col">
              {isTranslating && !translatedText ? (
                <div className="flex-1 flex justify-center items-center">
                  <div className="flex items-center space-x-3">
                    <Loader2 size={24} className="animate-spin text-indigo-600" />
                    <span className="text-gray-600">{t('translationArea.buttons.working')}</span>
                  </div>
                </div>
              ) : translatedText ? (
                <div className="flex-1 overflow-y-auto p-4 pb-24">
                  <p className="text-lg leading-relaxed whitespace-pre-wrap">{translatedText}</p>
                  <TranslatorRating
                    className="mt-5"
                    enableCommentPrompt={enableCommentNudge}
                    resetKey={ratingResetKey}
                  />
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-gray-400 italic text-lg">{t('translationArea.emptyState')}</p>
                </div>
              )}
            </div>

            {/* Copy Button - Right Bottom Corner */}
            <button
              onClick={handleCopy}
              disabled={!translatedText}
              className="absolute bottom-4 right-4 w-12 h-12 bg-gray-400 bg-opacity-30 hover:bg-green-500 disabled:bg-gray-300 disabled:bg-opacity-50 text-gray-600 hover:text-white disabled:text-gray-400 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center group disabled:cursor-not-allowed"
              title={t('translationArea.copyTooltip')}
            >
              {copied ? <CheckIcon /> : <CopyIcon />}
              <span className="absolute bottom-14 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                {copied ? t('translationArea.copySuccess') : t('translationArea.copyIdle')}
              </span>
            </button>
          </div>
        </div>
      </div>

      <CommentNudgeBanner
        burstKey={burstKey}
        onCommentClick={() => {
          hideCommentNudge();
          scrollToCommentSection();
        }}
        visible={isCommentNudgeVisible}
      />

      {/* Desktop Action Bar */}
      <div className="p-6 border-t border-gray-200 bg-gray-50 rounded-b-lg hidden lg:block">
        <div className="flex justify-center">
          <button
            onClick={handleTranslate}
            disabled={isTranslating || !inputText.trim()}
            className="px-12 py-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center space-x-3 font-medium text-lg shadow-md"
          >
            {isTranslating ? (
              <>
                <Loader2 size={22} className="animate-spin" />
                <span>{t('translationArea.buttons.working')}</span>
              </>
            ) : (
              <span>{t('translationArea.buttons.idle')}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TranslationArea;
