'use client';

import React, { useState } from 'react';
import { Copy, Loader2, AlertCircle, X, ArrowLeftRight, Volume2, FileText } from 'lucide-react';
import { performTranslation } from '../utils/translationUtils';
import { useAuth } from '../contexts/AuthContext';
import { canSubmit, recordSubmit } from '../utils/rateLimit';
import LoginButton from '../components/auth/LoginButton';

interface TranslationAreaProps {
  translatorId: string;
}

const TranslationArea: React.FC<TranslationAreaProps> = ({ translatorId }) => {
  const { user } = useAuth();
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceLanguage, setSourceLanguage] = useState('auto');
  const [targetLanguage, setTargetLanguage] = useState('en');
  const MAX_CHARS = 1500;

  const languages = [
    { code: 'auto', name: 'Detect Language' },
    { code: 'en', name: 'English' },
    { code: 'zh', name: '中文' },
    { code: 'es', name: 'Español' },
    { code: 'fr', name: 'Français' },
    { code: 'de', name: 'Deutsch' },
    { code: 'ja', name: '日本語' },
    { code: 'ko', name: '한국어' },
    { code: 'ru', name: 'Русский' },
    { code: 'ar', name: 'العربية' },
  ];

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
    
    const maxPerHour = user ? 30 : 3;
    
    if (!canSubmit('translate', maxPerHour)) {
      setError(user 
        ? 'You have reached the limit. Please take a break and come back later.' 
        : 'You have reached the limit. Please take a break and come back later. Login to unlock more quota.');
      return;
    }

    setIsTranslating(true);
    setTranslatedText('');
    setError(null);

    try {
      const result = await performTranslation(
        inputText,
        translatorId,
        (chunk) => {
          setTranslatedText(prev => prev + chunk);
        }
      );

      recordSubmit('translate');

      if (result.translated.includes('Translation failed')) {
        setError(result.translated);
      }
    } catch (error) {
      console.error('Translation error:', error);
      setError('An unexpected error occurred. Please try again later.');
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
    setError(null);
  };

  const handleSwapLanguages = () => {
    if (sourceLanguage !== 'auto') {
      const temp = sourceLanguage;
      setSourceLanguage(targetLanguage);
      setTargetLanguage(temp);
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window && text.trim()) {
      const utterance = new SpeechSynthesisUtterance(text);
      speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200">
      {/* Language Selection Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-b border-gray-200 bg-gray-50 rounded-t-lg">
        <div className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-4 w-full">
          {/* Source Language */}
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">From:</label>
            <select
              value={sourceLanguage}
              onChange={(e) => setSourceLanguage(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white"
            >
              {languages.map(lang => (
                <option key={lang.code} value={lang.code}>{lang.name}</option>
              ))}
            </select>
          </div>

          {/* Swap Button */}
          <button
            onClick={handleSwapLanguages}
            disabled={sourceLanguage === 'auto'}
            className="p-2 rounded-md hover:bg-gray-200 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Swap languages"
          >
            <ArrowLeftRight size={18} className="text-gray-600" />
          </button>

          {/* Target Language */}
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">To:</label>
            <select
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white"
            >
              {languages.filter(lang => lang.code !== 'auto').map(lang => (
                <option key={lang.code} value={lang.code}>{lang.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Document Upload Hint */}
        <div className="flex items-center text-sm text-gray-500 mt-2 sm:mt-0">
          <FileText size={16} className="mr-1" />
          <span>Drag files here</span>
        </div>
      </div>

      {/* Main Translation Areas */}
      <div className="flex flex-col lg:flex-row min-h-[500px]">
        {/* Input Section */}
        <div className="flex-1 flex flex-col border-r-0 lg:border-r border-gray-200">
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Enter text</span>
              <button
                onClick={() => speakText(inputText)}
                disabled={!inputText.trim()}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                title="Listen to input text"
              >
                <Volume2 size={16} className="text-gray-500" />
              </button>
            </div>
            <button
              onClick={handleClearInput}
              disabled={!inputText}
              className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
              title="Clear input"
            >
              <X size={16} className="text-gray-500" />
            </button>
          </div>

          <div className="flex-1 p-4 flex flex-col">
            <textarea
              id="inputText"
              value={inputText}
              onChange={handleInputChange}
              className="flex-1 w-full p-4 border-0 resize-none focus:outline-none text-lg leading-relaxed placeholder-gray-400"
              placeholder="Type your text here..."
              style={{ minHeight: '200px' }}
            />
            <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-100">
              <div className="text-sm text-gray-500">
                {inputText.length}/{MAX_CHARS} characters
              </div>
              {inputText.length >= MAX_CHARS && (
                <span className="text-sm text-red-500">Maximum limit reached</span>
              )}
            </div>
          </div>
        </div>

        {/* Output Section */}
        <div className="flex-1 flex flex-col bg-gray-50">
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Translation</span>
              <button
                onClick={() => speakText(translatedText)}
                disabled={!translatedText.trim()}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                title="Listen to translation"
              >
                <Volume2 size={16} className="text-gray-500" />
              </button>
            </div>
            <button
              onClick={handleCopy}
              disabled={!translatedText}
              className="flex items-center space-x-1 px-3 py-1.5 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Copy translation"
            >
              <Copy size={16} className="text-gray-600" />
              <span className="text-sm text-gray-700">{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex-1 p-4">
            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md flex flex-col items-start">
                <div className="flex items-start">
                  <AlertCircle size={20} className="text-red-500 mr-2 mt-0.5 flex-shrink-0" />
                  <p className="text-red-700">{error}</p>
                </div>
                
                {!user && error.includes('Login to unlock more quota') && (
                  <div className="mt-3 ml-7">
                    <p className="text-sm text-gray-600 mb-2">Sign in to get higher translation limits:</p>
                    <LoginButton />
                  </div>
                )}
              </div>
            )}

            <div className="h-full flex flex-col">
              {isTranslating && !translatedText ? (
                <div className="flex-1 flex justify-center items-center">
                  <div className="flex items-center space-x-3">
                    <Loader2 size={24} className="animate-spin text-indigo-600" />
                    <span className="text-gray-600">Translating...</span>
                  </div>
                </div>
              ) : translatedText ? (
                <div className="flex-1 overflow-y-auto">
                  <p className="text-lg leading-relaxed whitespace-pre-wrap">{translatedText}</p>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-gray-400 italic">Translation will appear here...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-lg">
        <div className="flex justify-center">
          <button
            onClick={handleTranslate}
            disabled={isTranslating || !inputText.trim()}
            className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center space-x-2 font-medium"
          >
            {isTranslating ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                <span>Translating...</span>
              </>
            ) : (
              <span>Translate</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TranslationArea; 