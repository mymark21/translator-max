'use client';

import React, { useState } from 'react';
import { Loader2, LogIn } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import LoginButton from '../../components/auth/LoginButton';
import { canSubmit, recordSubmit } from '../../utils/rateLimit';

export default function CreatePage() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    rules: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{ slug: string; description: string } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Translator name is required';
    if (!formData.rules.trim()) newErrors.rules = 'Translation rules are required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!canSubmit('create_translator')) {
      setErrors({ submit: 'Rate limited. Please try again later.' });
      return;
    }

    if (!validateForm()) return;

    setIsSubmitting(true);
    setErrors({});

    try {
      const response = await fetch('/api/generate-translator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user?.email,
          title: formData.name,
          description: formData.description,
          rules: formData.rules,
        }),
      });

      const data = await response.json() as { success?: boolean; slug?: string; description?: string; error?: string };

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate translator');
      }

      recordSubmit('create_translator');
      setResult({ slug: data.slug!, description: data.description! });
      setFormData({ name: '', description: '', rules: '' });
    } catch (error: any) {
      setErrors({ submit: error.message || 'Failed to generate translator. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-gray-50 py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Create Your Own Translator</h1>
          <p className="text-lg text-gray-600">
            Have a unique language or translation style you'd like to share? Describe it and AI will generate it for you.
          </p>
        </div>

        {result ? (
          <div className="bg-green-50 border border-green-200 rounded-lg p-8">
            <h2 className="text-2xl font-bold text-green-800 mb-4">Translator Created!</h2>
            <p className="text-sm text-gray-500 mb-2">Slug ID</p>
            <p className="font-mono text-indigo-700 bg-white border border-indigo-200 rounded px-3 py-2 mb-4 break-all">{result.slug}</p>
            <p className="text-sm text-gray-500 mb-2">Generated Description</p>
            <p className="text-gray-700 mb-6">{result.description}</p>
            <div className="flex gap-4">
              <button
                onClick={() => setResult(null)}
                className="bg-indigo-600 text-white px-6 py-3 rounded-md hover:bg-indigo-700 transition-colors duration-200"
              >
                Create Another
              </button>
              <a
                href="/profile"
                className="border border-indigo-600 text-indigo-600 px-6 py-3 rounded-md hover:bg-indigo-50 transition-colors duration-200"
              >
                View My Translators
              </a>
            </div>
          </div>
        ) : !user ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <div className="flex flex-col items-center justify-center py-8">
              <div className="bg-indigo-100 p-4 rounded-full mb-4">
                <LogIn size={32} className="text-indigo-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Login Required</h2>
              <p className="text-gray-600 mb-6 max-w-md">
                You need to be logged in to create your own translator.
              </p>
              <LoginButton />
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-8">
            <form onSubmit={handleSubmit}>
              <div className="mb-6">
                <label htmlFor="name" className="block text-gray-700 font-medium mb-2">
                  Translator Name:
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={`w-full p-3 border ${errors.name ? 'border-red-500' : 'border-gray-300'} rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500`}
                  placeholder="e.g., Pirate Speak Translator"
                />
                {errors.name && <p className="mt-1 text-red-500 text-sm">{errors.name}</p>}
              </div>

              <div className="mb-6">
                <label htmlFor="description" className="block text-gray-700 font-medium mb-2">
                  Description: <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-h-24"
                  placeholder="Briefly describe what your translator does..."
                />
              </div>

              <div className="mb-6">
                <label htmlFor="rules" className="block text-gray-700 font-medium mb-2">
                  Translation Rules:
                </label>
                <textarea
                  id="rules"
                  name="rules"
                  value={formData.rules}
                  onChange={handleChange}
                  className={`w-full p-3 border ${errors.rules ? 'border-red-500' : 'border-gray-300'} rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-h-48`}
                  placeholder="Explain how your translator works. E.g., 'Replace r with arr, add matey at end of sentences...'"
                />
                {errors.rules && <p className="mt-1 text-red-500 text-sm">{errors.rules}</p>}
              </div>

              {errors.submit && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-red-600">{errors.submit}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-indigo-600 text-white px-6 py-3 rounded-md hover:bg-indigo-700 transition-colors duration-200 font-medium disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={20} className="mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  'Generate Translator'
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
