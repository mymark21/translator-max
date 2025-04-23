'use client';

import React, { useState } from 'react';
import { Copy, Loader2, AlertCircle } from 'lucide-react';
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
  const MAX_CHARS = 1500;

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
    
    // 根据登录状态设置不同的频率限制
    const maxPerHour = user ? 30 : 3;
    
    // 检查是否达到提交频率限制
    if (!canSubmit('translate', maxPerHour)) {
      setError(user 
        ? 'You have reached the limit. Please take a break and come back later.' 
        : 'You have reached the limit. Please take a break and come back later. Login to unlock more quota.');
      return;
    }

    setIsTranslating(true);
    setTranslatedText('');
    setError(null); // 重置错误状态

    try {
      const result = await performTranslation(
        inputText,
        translatorId,
        (chunk) => {
          setTranslatedText(prev => prev + chunk);
        }
      );

      // 记录本次翻译
      recordSubmit('translate');

      // 检查翻译结果是否包含错误信息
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

    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="mb-6">
        <label htmlFor="inputText" className="block text-lg font-medium text-gray-700 mb-2">
          Enter text to translate:
        </label>
        <textarea
          id="inputText"
          value={inputText}
          onChange={handleInputChange}
          className="w-full h-40 p-4 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="Type your text here..."
        />
        <div className="mt-2 text-sm text-gray-500 flex justify-between">
          <span>{inputText.length}/{MAX_CHARS} characters</span>
          {inputText.length >= MAX_CHARS && (
            <span className="text-red-500">Maximum character limit reached</span>
          )}
        </div>
      </div>

      <div className="flex justify-between mb-6">
        <button
          onClick={handleTranslate}
          disabled={isTranslating || !inputText.trim()}
          className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 transition-colors duration-200 disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center justify-center"
        >
          {isTranslating ? (
            <>
              <Loader2 size={18} className="mr-2 animate-spin" />
              Translating...
            </>
          ) : (
            'Translate'
          )}
        </button>

        <button
          onClick={handleCopy}
          disabled={!translatedText}
          className="bg-gray-200 text-gray-800 px-6 py-2 rounded-md hover:bg-gray-300 transition-colors duration-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed flex items-center"
        >
          <Copy size={18} className="mr-2" />
          {copied ? 'Copied!' : 'Copy Text'}
        </button>
      </div>

      <div className="mt-6">
        <h3 className="text-lg font-medium text-gray-700 mb-2">Translation:</h3>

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

        <div className="w-full min-h-40 p-4 bg-gray-50 border border-gray-300 rounded-md">
          {translatedText ? (
            <p className="whitespace-pre-wrap">{translatedText}</p>
          ) : (
            <p className="text-gray-400 italic">Translation will appear here...</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default TranslationArea;
