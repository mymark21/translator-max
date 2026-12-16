'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import TurnstileWidget, { TurnstileWidgetHandle } from '../../components/TurnstileWidget';

export default function FeatureRequestsPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    featureRequest: '',
    useCase: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [tokenTimestamp, setTokenTimestamp] = useState<number>(0);
  const widgetRef = useRef<TurnstileWidgetHandle | null>(null);
  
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
    
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    
    if (!formData.featureRequest.trim()) {
      newErrors.featureRequest = 'Feature request is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const isTurnstileFailure = (status: number, code?: string) => {
    return status === 403 || status === 409 || (Boolean(code) && String(code).startsWith('TURNSTILE_'));
  };

  const postFeatureRequest = async (token: string) => {
    const res = await fetch('https://translator-api.tangchijin.workers.dev/api/feature-requests', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...formData,
        turnstile_token: token,
      }),
    });

    let payload: { code?: string; error?: string } | null = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }

    return { res, payload };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors.turnstile;
      return newErrors;
    });

    try {
      // 4. Before POSTing, if there is no token or the token is older than 240s, refresh first
      let currentToken = turnstileToken || widgetRef.current?.getToken() || null;
      const now = Date.now();

      if (!currentToken || now - tokenTimestamp > 240 * 1000) {
        const freshToken = (await widgetRef.current?.refresh()) ?? null;
        if (!freshToken) {
          setIsSubmitting(false);
          setTurnstileToken(null);
          setTokenTimestamp(0);
          setErrors((prev) => ({ ...prev, turnstile: 'Verification failed. Please try again.' }));
          return;
        }
        currentToken = freshToken;
        setTurnstileToken(freshToken);
        setTokenTimestamp(Date.now());
      }

      // First attempt
      const attempt1 = await postFeatureRequest(currentToken);

      if (attempt1.res.ok) {
        // Invalidate token after any attempt
        setTurnstileToken(null);
        setTokenTimestamp(0);
        void widgetRef.current?.refresh();

        setIsSubmitting(false);
        setSubmitted(true);
        setFormData({
          name: '',
          email: '',
          featureRequest: '',
          useCase: '',
        });
        return;
      }

      // 5. On a 403 / 409 / code.startsWith('TURNSTILE_') response, refresh once and retry the POST once
      if (isTurnstileFailure(attempt1.res.status, attempt1.payload?.code)) {
        setTurnstileToken(null);
        setTokenTimestamp(0);

        const retryToken = (await widgetRef.current?.refresh()) ?? null;
        if (retryToken) {
          setTurnstileToken(retryToken);
          setTokenTimestamp(Date.now());

          // Second POST attempt
          const attempt2 = await postFeatureRequest(retryToken);

          // Invalidate retry token after attempt
          setTurnstileToken(null);
          setTokenTimestamp(0);
          void widgetRef.current?.refresh();

          if (attempt2.res.ok) {
            setIsSubmitting(false);
            setSubmitted(true);
            setFormData({
              name: '',
              email: '',
              featureRequest: '',
              useCase: '',
            });
            return;
          }

          setIsSubmitting(false);
          if (isTurnstileFailure(attempt2.res.status, attempt2.payload?.code)) {
            setErrors((prev) => ({ ...prev, turnstile: 'Verification failed. Please try again.' }));
          } else {
            alert(attempt2.payload?.error || 'Failed to submit. Please try again.');
          }
          return;
        } else {
          // Token refresh failed on retry
          setIsSubmitting(false);
          setTurnstileToken(null);
          setTokenTimestamp(0);
          void widgetRef.current?.refresh();
          setErrors((prev) => ({ ...prev, turnstile: 'Verification failed. Please try again.' }));
          return;
        }
      }

      // Non-turnstile failure on attempt 1
      setTurnstileToken(null);
      setTokenTimestamp(0);
      void widgetRef.current?.refresh();
      setIsSubmitting(false);
      alert(attempt1.payload?.error || 'Failed to submit. Please try again.');
    } catch {
      setTurnstileToken(null);
      setTokenTimestamp(0);
      void widgetRef.current?.refresh();
      setIsSubmitting(false);
      alert('Failed to submit. Please try again.');
    }
  };
  
  return (
    <div className="bg-slate-50 min-h-screen py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link 
          href="/" 
          className="inline-flex items-center text-indigo-600 hover:text-indigo-800 mb-8"
        >
          <ArrowLeft size={16} className="mr-2" />
          Back to home
        </Link>

        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-6">Feature Requests</h1>
          
          <div className="prose max-w-none mb-8">
            <p className="text-slate-700">
              Have an idea for a new feature? We'd love to hear it! Your feedback helps us make Translator Max better for everyone.
            </p>
          </div>
          
          {submitted ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center">
              <h2 className="text-2xl font-bold text-green-800 mb-4">Thank You!</h2>
              <p className="text-lg text-green-700 mb-6">
                Your feature request has been submitted successfully. We appreciate your input and will carefully consider your suggestion.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700 transition-colors duration-200"
              >
                Submit Another Request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="name" className="block text-slate-700 font-medium mb-2">
                  Your Name:
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={`w-full p-3 border ${errors.name ? 'border-red-500' : 'border-slate-300'} rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500`}
                />
                {errors.name && <p className="mt-1 text-red-500 text-sm">{errors.name}</p>}
              </div>
              
              <div>
                <label htmlFor="email" className="block text-slate-700 font-medium mb-2">
                  Your Email:
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`w-full p-3 border ${errors.email ? 'border-red-500' : 'border-slate-300'} rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500`}
                />
                {errors.email && <p className="mt-1 text-red-500 text-sm">{errors.email}</p>}
              </div>
              
              <div>
                <label htmlFor="featureRequest" className="block text-slate-700 font-medium mb-2">
                  Feature Request:
                </label>
                <textarea
                  id="featureRequest"
                  name="featureRequest"
                  value={formData.featureRequest}
                  onChange={handleChange}
                  className={`w-full p-3 border ${errors.featureRequest ? 'border-red-500' : 'border-slate-300'} rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-h-32`}
                  placeholder="Describe the feature you'd like to see..."
                />
                {errors.featureRequest && <p className="mt-1 text-red-500 text-sm">{errors.featureRequest}</p>}
              </div>
              
              <div>
                <label htmlFor="useCase" className="block text-slate-700 font-medium mb-2">
                  Use Case (Optional):
                </label>
                <textarea
                  id="useCase"
                  name="useCase"
                  value={formData.useCase}
                  onChange={handleChange}
                  className="w-full p-3 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-h-24"
                  placeholder="How would you use this feature? Why is it important to you?"
                />
              </div>

              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  {!turnstileToken && (
                    <p className="text-sm text-slate-500">Please click the verification box first.</p>
                  )}
                  <TurnstileWidget
                    onReady={(handle) => {
                      widgetRef.current = handle;
                    }}
                    onSuccess={(token) => {
                      setTurnstileToken(token);
                      setTokenTimestamp(Date.now());
                      setErrors((prev) => {
                        const newErrors = { ...prev };
                        delete newErrors.turnstile;
                        return newErrors;
                      });
                    }}
                    onError={() => {
                      setTurnstileToken(null);
                      setTokenTimestamp(0);
                      setErrors((prev) => ({ ...prev, turnstile: 'Verification failed. Please try again.' }));
                    }}
                    onExpire={() => {
                      setTurnstileToken(null);
                      setTokenTimestamp(0);
                    }}
                  />
                  {errors.turnstile && <p className="mt-1 text-red-500 text-sm">{errors.turnstile}</p>}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center px-6 py-3 rounded-md transition-colors duration-200 sm:w-auto bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={20} className="mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    'Submit Feature Request'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
