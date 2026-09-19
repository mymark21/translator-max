'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import LoginButton from '../../components/auth/LoginButton';

interface UserTranslator {
  slug: string;
  title: string;
  description: string;
  created_at: string;
}

export default function ProfilePage() {
  const { user, loading } = useAuth();
  const [translators, setTranslators] = useState<UserTranslator[]>([]);
  const [loadingTranslators, setLoadingTranslators] = useState(true);

  useEffect(() => {
    if (loading) return;
    if (!user?.email) { setLoadingTranslators(false); return; }
    setLoadingTranslators(true);
    fetch(`https://translator-api.tangchijin.workers.dev/api/user-translators?email=${encodeURIComponent(user.email)}`)
      .then(res => res.json() as Promise<{ success: boolean; data: UserTranslator[] }>)
      .then((data) => {
        if (data.success) setTranslators(data.data);
      })
      .catch(() => {})
      .finally(() => setLoadingTranslators(false));
  }, [user?.email, loading]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Your Profile</h1>

      {user ? (
        <>
          {/* User Info */}
          <div className="bg-white shadow-md rounded-lg p-6 mb-8">
            <h2 className="text-xl font-semibold">{user.displayName || 'User'}</h2>
            <p className="text-gray-600">{user.email}</p>
            <p className="text-gray-500 text-sm mt-2">
              Logged in with{' '}
              {user.providerData.some((provider) => provider.providerId === 'google.com')
                ? 'Google'
                : 'email'}
              . You can use all features of Translator Max.
            </p>
          </div>

          {/* Published Translators */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">Published Translator History</h2>
            {loadingTranslators ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600"></div>
              </div>
            ) : translators.length === 0 ? (
              <div className="bg-white shadow-md rounded-lg p-6 text-center text-gray-500">
                <p className="mb-4">You haven't created any translators yet.</p>
                <a
                  href="/create"
                  className="inline-block bg-indigo-600 text-white px-5 py-2 rounded-md hover:bg-indigo-700 transition-colors"
                >
                  Create Your First Translator
                </a>
              </div>
            ) : (
              <div className="space-y-4">
                {translators.map((t) => (
                  <a key={t.slug} href={`/my-translator/${t.slug}`} className="block bg-white shadow-md rounded-lg p-5 hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-lg font-semibold text-gray-800">{t.title}</h3>
                      <div className="flex items-center gap-3 ml-4 shrink-0">
                        <span className="text-xs text-gray-400">{new Date(t.created_at).toLocaleDateString()}</span>
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm">{t.description}</p>
                  </a>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="bg-white shadow-md rounded-lg p-6 text-center">
          <h2 className="text-xl font-semibold mb-4">You are not logged in</h2>
          <p className="text-gray-600 mb-6">
            Sign in with your Google account to access your profile and saved translators.
          </p>
          <div className="flex justify-center">
            <LoginButton />
          </div>
        </div>
      )}
    </div>
  );
}
