'use client';

import React, { useState } from 'react';
import { Loader2, LogIn } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import LoginButton from '../../components/auth/LoginButton';
import { canSubmitDaily, recordSubmitDaily, getResetTimeString } from '../../utils/rateLimit';

type Stage = 'form' | 'generating' | 'generated' | 'publishing';

export default function CreatePage() {
  const { user, isVerifiedUser, getIdToken } = useAuth();
  const [formData, setFormData] = useState({ name: '', description: '', rules: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>('form');
  const [generatedDescription, setGeneratedDescription] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => { const n = { ...prev }; delete n[name]; return n; });
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!formData.name.trim()) e.name = 'Translator name is required';
    if (!formData.rules.trim()) e.rules = 'Translation rules are required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitDaily('generate_translator', 10)) {
      setErrors({ submit: `To prevent abuse, each person is limited to 10 uses of Generate Translator per day. You can come back at ${getResetTimeString()} when you'll be able to use this feature again.` });
      return;
    }
    if (!validate()) return;

    setStage('generating');
    setErrors({});
    setFormData(prev => ({ ...prev, rules: '' }));

    try {
      const idToken = await getIdToken();
      if (!idToken) throw new Error('Please sign in to use Generate Translator.');

      const res = await fetch('/api/generate-translator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.name,
          description: formData.description,
          rules: formData.rules,
          idToken,
        }),
      });

      if (!res.ok) {
        let message = 'Failed to generate';
        try {
          const data = await res.json();
          if (data?.error) message = data.error;
        } catch {}
        throw new Error(message);
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error('No stream');

      let fullText = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        fullText += chunk;
        setFormData(prev => ({ ...prev, rules: fullText }));
      }

      // Parse out ENHANCED_RULES and DESCRIPTION
      const rulesMatch = fullText.match(/ENHANCED_RULES:\n([\s\S]*?)\n\nDESCRIPTION:/);
      const descMatch = fullText.match(/DESCRIPTION:\n([\s\S]*?)$/);
      const enhancedRules = rulesMatch?.[1]?.trim() || fullText;
      const generatedDesc = descMatch?.[1]?.trim() || '';

      setFormData(prev => ({ ...prev, rules: enhancedRules }));
      setGeneratedDescription(generatedDesc);
      recordSubmitDaily('generate_translator');
      setStage('generated');
    } catch (err: any) {
      setErrors({ submit: err.message || 'Failed to generate. Please try again.' });
      setStage('form');
    }
  };

  const handlePublish = async () => {
    if (!user?.email) return;

    if (!isVerifiedUser) {
      setErrors({ submit: 'Email verification is required before publishing a translator. Please check your inbox and verify your email.' });
      return;
    }

    if (!canSubmitDaily('publish_translator', 3)) {
      setErrors({ submit: `To prevent abuse, each person is limited to 3 published translators per day. You can come back at ${getResetTimeString()} when you'll be able to use this feature again.` });
      return;
    }

    setStage('publishing');
    try {
      const res = await fetch('https://translator-api.tangchijin.workers.dev/api/user-translators', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          title: formData.name,
          description: generatedDescription,
          rules: formData.rules,
        }),
      });
      const data = await res.json() as { success?: boolean; slug?: string; error?: string };
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to publish');

      recordSubmitDaily('publish_translator');
      window.location.href = `/my-translator/${data.slug}`;
    } catch (err: any) {
      setErrors({ submit: err.message || 'Failed to publish. Please try again.' });
      setStage('generated');
    }
  };

  const isGenerated = stage === 'generated' || stage === 'publishing';
  const isLoading = stage === 'publishing';

  return (
    <div className="relative bg-slate-50 py-16">
      {/* Loading overlay */}
      {stage === 'generating' && (
        <div className="absolute inset-0 bg-white/50 z-10 flex flex-col items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent mb-3"></div>
          <p className="text-indigo-700 font-medium">Generating...</p>
        </div>
      )}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-slate-900 mb-4">Create Your Own Translator</h1>
          <p className="text-lg text-slate-600">
            Describe your idea — AI will turn it into a fully detailed translator.
          </p>
        </div>

        {!user ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <div className="flex flex-col items-center justify-center py-8">
              <div className="bg-indigo-100 p-4 rounded-full mb-4">
                <LogIn size={32} className="text-indigo-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-4">Login Required</h2>
              <p className="text-slate-600 mb-6 max-w-md">You need to be logged in to create a translator.</p>
              <LoginButton />
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-8">
            <form onSubmit={handleGenerate}>
              {/* Name field - dimmed after generation */}
              <div className={`mb-6 transition-opacity duration-300 ${isGenerated ? 'opacity-40 pointer-events-none' : ''}`}>
                <label htmlFor="name" className="block text-slate-700 font-medium mb-2">Translator Name:</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={`w-full p-3 border ${errors.name ? 'border-red-500' : 'border-slate-300'} rounded-md focus:ring-2 focus:ring-indigo-500`}
                  placeholder="e.g., Pirate Speak Translator"
                />
                {errors.name && <p className="mt-1 text-red-500 text-sm">{errors.name}</p>}
              </div>

              {/* Description field - dimmed after generation */}
              <div className={`mb-6 transition-opacity duration-300 ${isGenerated ? 'opacity-40 pointer-events-none' : ''}`}>
                <label htmlFor="description" className="block text-slate-700 font-medium mb-2">
                  Description: <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  className="w-full p-3 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 min-h-24"
                  placeholder="Briefly describe what your translator does..."
                />
              </div>

              {/* Rules field - always active */}
              <div className="mb-6">
                <label htmlFor="rules" className="block text-slate-700 font-medium mb-2">
                  Translation Rules:
                  {isGenerated && <span className="ml-2 text-green-600 text-sm font-normal">✓ AI enhanced</span>}
                </label>
                <textarea
                  id="rules"
                  name="rules"
                  value={formData.rules}
                  onChange={handleChange}
                  className={`w-full p-3 border ${errors.rules ? 'border-red-500' : isGenerated ? 'border-green-400 ring-2 ring-green-100' : 'border-slate-300'} rounded-md focus:ring-2 focus:ring-indigo-500 min-h-48`}
                  placeholder="Explain how your translator works..."
                />
                {errors.rules && <p className="mt-1 text-red-500 text-sm">{errors.rules}</p>}
              </div>

              {user && !isVerifiedUser && (
                <div className="mb-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
                  <p className="text-sm text-amber-800">
                    Email verification required to publish custom translators. Check your inbox or{' '}
                    <a href="/profile" className="font-medium text-indigo-600 hover:text-indigo-700">
                      profile
                    </a>{' '}
                    to verify.
                  </p>
                </div>
              )}

              {errors.submit && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-red-600">{errors.submit}</p>
                </div>
              )}

              {/* Buttons */}
              {!isGenerated ? (
                <button
                  type="submit"
                  className="w-full bg-indigo-600 text-white px-6 py-3 rounded-md hover:bg-indigo-700 transition-colors font-medium disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  Generate Translator
                </button>
              ) : (
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStage('form')}
                    disabled={isLoading}
                    className="flex-1 border border-slate-300 text-slate-700 px-6 py-3 rounded-md hover:bg-slate-50 transition-colors font-medium disabled:opacity-40"
                  >
                    Edit Again
                  </button>
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={isLoading || !isVerifiedUser}
                    title={
                      !isVerifiedUser
                        ? 'Please verify your email to publish this translator'
                        : undefined
                    }
                    className="flex-2 flex-grow-[2] bg-indigo-600 text-white px-6 py-3 rounded-md hover:bg-indigo-700 transition-colors font-medium disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    {isLoading ? (
                      <><Loader2 size={20} className="mr-2 animate-spin" />Publishing...</>
                    ) : (
                      'Publish and Go'
                    )}
                  </button>
                </div>
              )}

              <p className="mt-4 text-center text-xs text-slate-500">
                By creating or publishing a translator, you agree to our{' '}
                <a href="/acceptable-use-policy" target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline hover:text-indigo-800">
                  Acceptable Use Policy
                </a>
                . Content containing hate speech, harassment, adult material, malware, or illegal acts is strictly prohibited.
              </p>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
