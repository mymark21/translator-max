'use client';

import React, { useState } from 'react';
import { Loader2, AlertCircle, LogIn } from 'lucide-react';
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
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Clear error when user starts typing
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

    // Check if user is logged in
    if (!user) {
      newErrors.auth = 'You must be logged in to submit a translator';
    }

    if (!formData.name.trim()) {
      newErrors.name = 'Translator name is required';
    }

    if (!formData.rules.trim()) {
      newErrors.rules = 'Translation rules are required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 限制每小时最多 3 次
    if (!canSubmit('create_translator')) {
      setErrors(prev => ({
        ...prev,
        submit: 'Your account has been rate limited. Please try again later.'
      }));
      return;
    }

    if (validateForm()) {
      setIsSubmitting(true);

      try {
        const response = await fetch('/api/create-translator', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: user?.email,
            title: formData.name,
            description: formData.description,
            rules: formData.rules,
            is_pass: false
          })
        });

        if (!response.ok) {
          throw new Error('Failed to submit translator');
        }

        recordSubmit('create_translator'); // 记录本次提交
        setIsSubmitting(false);
        setSubmitted(true);
        setFormData({
          name: '',
          description: '',
          rules: ''
        });
      } catch (error) {
        console.error('Error submitting translator:', error);
        setErrors(prev => ({
          ...prev,
          submit: 'Failed to submit translator. Please try again.'
        }));
        setIsSubmitting(false);
      }
    }
  };

  return (
    <div className="bg-gray-50 py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Create Your Own Translator</h1>
          <p className="text-lg text-gray-600">
            Have a unique language or translation style you'd like to share with the world?
            We'll help you build it!
          </p>
        </div>

        {submitted ? (
          <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center">
            <h2 className="text-2xl font-bold text-green-800 mb-4">Submission Received!</h2>
            <p className="text-lg text-green-700 mb-6">
              Thank you for your submission! Our team will review your translator idea and get back to you within 3-5 business days.
            </p>
            <a
              href="/translators"
              className="bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700 transition-colors duration-200 inline-block"
            >
              View All Translators
            </a>
          </div>
        ) : !user ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <div className="flex flex-col items-center justify-center py-8">
              <div className="bg-indigo-100 p-4 rounded-full mb-4">
                <LogIn size={32} className="text-indigo-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Login Required</h2>
              <p className="text-gray-600 mb-6 max-w-md">
                You need to be logged in to create your own translator. Please sign in with your Google account to continue.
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
                  className={`w-full p-3 border ${errors.description ? 'border-red-500' : 'border-gray-300'} rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-h-32`}
                  placeholder="Describe what your translator does and why it's interesting..."
                />
                {errors.description && <p className="mt-1 text-red-500 text-sm">{errors.description}</p>}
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
                  placeholder="Explain how your translator works. E.g., 'Replace 'r' with 'arr', add 'matey' at the end of sentences...'"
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
                    Submitting...
                  </>
                ) : (
                  'Submit Translator Idea'
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
