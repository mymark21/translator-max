'use client';

import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import LoginButton from '../../components/auth/LoginButton';

export default function ProfilePage() {
  const { user, loading } = useAuth();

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
        <div className="bg-white shadow-md rounded-lg p-6">
          <div className="flex items-center space-x-4 mb-6">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                className="w-16 h-16 rounded-full"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xl">
                {user.displayName ? user.displayName[0].toUpperCase() : 'U'}
              </div>
            )}
            <div>
              <h2 className="text-xl font-semibold">{user.displayName || 'User'}</h2>
              <p className="text-gray-600">{user.email}</p>
            </div>
          </div>
          <div className="border-t pt-4">
            <p className="text-gray-700">
              You are logged in with your Google account. You can use all features of Translator Max.
            </p>
          </div>
        </div>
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
