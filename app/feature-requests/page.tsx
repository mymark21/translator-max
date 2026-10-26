'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import TurnstileWidget from '../../components/TurnstileWidget';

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
  // Bumped after a successful submission so the widget re-mounts and fetches a
  // fresh token instead of re-using the one the server already consumed.
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  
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
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!turnstileToken) {
      setErrors({ ...errors, turnstile: 'Please complete the verification challenge.' });
      return;
    }

    if (validateForm()) {
      setIsSubmitting(true);

      try {
        const res = await fetch('https://translator-api.tangchijin.workers.dev/api/feature-requests', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...formData,
            turnstile_token: turnstileToken,
          })
        });

        if (!res.ok) throw new Error('Failed to submit feature request');

        setIsSubmitting(false);
        setSubmitted(true);
        setFormData({
          name: '',
          email: '',
          featureRequest: '',
          useCase: ''
        });
        setTurnstileToken(null);
        setTurnstileResetKey((key) => key + 1);
      } catch (error) {
        setIsSubmitting(false);
        alert('Failed to submit. Please try again.');
      }
    }
  };
  
  return (
    <div className="bg-gray-50 min-h-screen py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link 
          href="/" 
          className="inline-flex items-center text-indigo-600 hover:text-indigo-800 mb-8"
        >
          <ArrowLeft size={16} className="mr-2" />
          Back to home
        </Link>

        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Feature Requests</h1>
          
          <div className="prose max-w-none mb-8">
            <p className="text-gray-700">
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
                <label htmlFor="name" className="block text-gray-700 font-medium mb-2">
                  Your Name:
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={`w-full p-3 border ${errors.name ? 'border-red-500' : 'border-gray-300'} rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500`}
                />
                {errors.name && <p className="mt-1 text-red-500 text-sm">{errors.name}</p>}
              </div>
              
              <div>
                <label htmlFor="email" className="block text-gray-700 font-medium mb-2">
                  Your Email:
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`w-full p-3 border ${errors.email ? 'border-red-500' : 'border-gray-300'} rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500`}
                />
                {errors.email && <p className="mt-1 text-red-500 text-sm">{errors.email}</p>}
              </div>
              
              <div>
                <label htmlFor="featureRequest" className="block text-gray-700 font-medium mb-2">
                  Feature Request:
                </label>
                <textarea
                  id="featureRequest"
                  name="featureRequest"
                  value={formData.featureRequest}
                  onChange={handleChange}
                  className={`w-full p-3 border ${errors.featureRequest ? 'border-red-500' : 'border-gray-300'} rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-h-32`}
                  placeholder="Describe the feature you'd like to see..."
                />
                {errors.featureRequest && <p className="mt-1 text-red-500 text-sm">{errors.featureRequest}</p>}
              </div>
              
              <div>
                <label htmlFor="useCase" className="block text-gray-700 font-medium mb-2">
                  Use Case (Optional):
                </label>
                <textarea
                  id="useCase"
                  name="useCase"
                  value={formData.useCase}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-h-24"
                  placeholder="How would you use this feature? Why is it important to you?"
                />
              </div>

              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  {!turnstileToken && (
                    <p className="text-sm text-gray-500">Please click the verification box first.</p>
                  )}
                  <TurnstileWidget
                    key={turnstileResetKey}
                    onSuccess={(token) => setTurnstileToken(token)}
                    onError={() => {
                      setTurnstileToken(null);
                      setErrors({ ...errors, turnstile: 'Verification failed. Please try again.' });
                    }}
                    onExpire={() => {
                      // The widget refreshes an expired token on its own.
                      setTurnstileToken(null);
                    }}
                  />
                  {errors.turnstile && <p className="mt-1 text-red-500 text-sm">{errors.turnstile}</p>}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !turnstileToken}
                  className={`flex w-full items-center justify-center px-6 py-3 rounded-md transition-colors duration-200 sm:w-auto ${
                    !turnstileToken
                      ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed'
                  }`}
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
