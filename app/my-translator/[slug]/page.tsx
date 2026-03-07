'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '../../../contexts/AuthContext';

interface TranslatorData {
  slug: string;
  email: string;
  title: string;
  description: string;
  rules: string;
  created_at: string;
}

export default function MyTranslatorPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [translator, setTranslator] = useState<TranslatorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!slug) return;
    fetch(`https://translator-api.tangchijin.workers.dev/api/user-translators/by-slug?slug=${encodeURIComponent(slug)}`)
      .then(res => res.json())
      .then((data: { success?: boolean; data?: TranslatorData; error?: string }) => {
        if (data.success && data.data) {
          setTranslator(data.data);
        } else {
          setError(data.error || 'Translator not found');
        }
      })
      .catch(() => setError('Failed to load translator'))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleTranslate = async () => {
    if (!inputText.trim() || !translator) return;

    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setIsTranslating(true);
    setOutputText('');

    try {
      const res = await fetch('/api/translate/custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: inputText, rules: translator.rules }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) throw new Error('Translation failed');

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) return;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setOutputText(prev => prev + decoder.decode(value));
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') setOutputText('Translation failed. Please try again.');
    } finally {
      setIsTranslating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
    );
  }

  if (error || !translator) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-red-500 text-lg">{error || 'Translator not found'}</p>
        <a href="/profile" className="mt-4 inline-block text-indigo-600 hover:underline">Back to Profile</a>
      </div>
    );
  }

  // Only the owner can view
  if (user && translator.email !== user.email) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-gray-500 text-lg">You don't have access to this translator.</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <a href="/profile" className="text-sm text-indigo-600 hover:underline mb-2 inline-block">← My Translators</a>
          <h1 className="text-3xl font-bold text-gray-900">{translator.title}</h1>
          {translator.description && (
            <p className="mt-2 text-gray-600">{translator.description}</p>
          )}
        </div>

        {/* Translation Area */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Input</label>
            <textarea
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              className="w-full h-64 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
              placeholder="Enter text to translate..."
            />
            <button
              onClick={handleTranslate}
              disabled={isTranslating || !inputText.trim()}
              className="mt-3 w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:bg-indigo-400 disabled:cursor-not-allowed"
            >
              {isTranslating ? 'Translating...' : 'Translate'}
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Output</label>
            <div className="w-full h-64 p-4 border border-gray-200 rounded-lg bg-white overflow-auto text-gray-800 whitespace-pre-wrap">
              {outputText || <span className="text-gray-400">Translation will appear here...</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
