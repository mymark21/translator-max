'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import LoginButton from './auth/LoginButton';
import { canSubmit, recordSubmit } from '../utils/rateLimit';
import TurnstileWidget from './TurnstileWidget';

interface Comment {
  email: string;
  content: string;
  from_url: string;
  created_at: string;
}

function maskUsername(name: string): string {
  if (name.length <= 3) {
    const mid = Math.floor(name.length / 2);
    return name.slice(0, mid) + '***' + name.slice(mid);
  }
  const start = Math.round((name.length - 3) / 2);
  return name.slice(0, start) + '***' + name.slice(start + 3);
}

const CommentSection: React.FC = () => {
  const { user } = useAuth();
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);

  useEffect(() => {
    const pageUrl = typeof window !== 'undefined' ? window.location.href : '';
    fetch(`https://translator-api.tangchijin.workers.dev/api/comments?url=${encodeURIComponent(pageUrl)}`)
      .then(res => res.json() as Promise<{ success: boolean; data: Comment[] }>)
      .then((data) => {
        if (data.success) setComments(data.data);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSubmitted(false);

    // 验证 Turnstile token
    if (!turnstileToken) {
      setIsSubmitting(false);
      setError('Please complete the verification challenge.');
      return;
    }

    // 限制每小时最多 3 次
    if (!canSubmit('comment')) {
      setIsSubmitting(false);
      setError('Your account has been rate limited. Please try again later.');
      return;
    }

    if (!user) {
      setError('User not found. Please sign in again.');
      setIsSubmitting(false);
      return;
    }
    try {
      const res = await fetch('https://translator-api.tangchijin.workers.dev/api/reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: user.email,
          reply_content: comment,
          from_url: typeof window !== 'undefined' ? window.location.href : '',
          turnstile_token: turnstileToken,
        })
      });
      if (!res.ok) throw new Error('Failed to submit comment.');
      recordSubmit('comment'); // 记录本次提交
      setIsSubmitting(false);
      setSubmitted(true);
      setComment('');
      setTurnstileToken(null); // 重置验证码
      setTimeout(() => {
        setSubmitted(false);
      }, 5000);
    } catch (err) {
      setIsSubmitting(false);
      setError('Failed to submit comment. Please try again.');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mt-12">
      {comments.length > 0 && (
        <div className="mb-8">
          <h3 className="text-2xl font-bold text-gray-800 mb-4">Comments</h3>
          <div className="space-y-4">
            {comments.map((c, i) => (
              <div key={i} className="border border-gray-200 rounded-md p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">{maskUsername(c.email.split('@')[0])}</span>
                  <span className="text-xs text-gray-400">{new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-gray-600 text-sm whitespace-pre-wrap">{c.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      <h3 className="text-2xl font-bold text-gray-800 mb-6">Leave a Comment</h3>
      {!user ? (
        <div className="mb-6 p-4 bg-yellow-50 text-yellow-800 rounded-md text-center">
          Please sign in to leave a comment. We look forward to hearing your thoughts!
          <div className="mt-4 flex justify-center"><LoginButton /></div>
        </div>
      ) : (
        <>
          {submitted && (
            <div className="mb-6 p-4 bg-green-100 text-green-800 rounded-md">
              Your comment has been submitted successfully and is awaiting moderation.
            </div>
          )}
          {error && (
            <div className="flex items-center justify-center text-red-500 text-sm mb-4">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <label htmlFor="comment" className="block text-gray-700 mb-2">
                Your Comment:
              </label>
              <textarea
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full min-h-32 p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Share your thoughts or ask a question..."
                required
              />
            </div>

            <div className="mb-6">
              <TurnstileWidget
                onSuccess={(token) => setTurnstileToken(token)}
                onError={() => setError('Verification failed. Please try again.')}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !turnstileToken}
              className="bg-indigo-600 text-white px-6 py-3 rounded-md hover:bg-indigo-700 transition-colors duration-200 disabled:bg-indigo-400 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Submitting...' : 'Post Comment'}
            </button>
          </form>
        </>
      )}
    </div>
  );
};

export default CommentSection;
