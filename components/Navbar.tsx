'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import LoginButton from './auth/LoginButton';
import UserProfile from './auth/UserProfile';
import EmailVerificationBanner from './auth/EmailVerificationBanner';
import TranslatorMaxIcon from './TranslatorMaxIcon';

const Navbar: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user } = useAuth();

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <>
      <EmailVerificationBanner />
      <nav className="bg-indigo-600 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2">
              <TranslatorMaxIcon size={28} className="text-white" />
              <span className="text-xl font-bold">Translator Max</span>
            </Link>
          </div>

          <div className="hidden md:flex items-center space-x-8">
            <Link href="/" className="text-white hover:text-indigo-200 transition-colors duration-200">
              Home
            </Link>
            <Link href="/translators" className="text-white hover:text-indigo-200 transition-colors duration-200">
              All Translators
            </Link>
            <Link href="/all-languages" className="text-white hover:text-indigo-200 transition-colors duration-200">
              All Languages
            </Link>
            <Link href="/create" className="text-white hover:text-indigo-200 transition-colors duration-200 relative">
              Create Your Own
              <span className="absolute -top-2 -right-6 px-1.5 py-0.5 text-[10px] font-bold bg-yellow-400 text-indigo-900 rounded-full uppercase leading-none">new</span>
            </Link>
            <Link href="/search" className="text-white hover:text-indigo-200 transition-colors duration-200">
              Search
            </Link>
            <Link href="/blog" className="text-white hover:text-indigo-200 transition-colors duration-200">
              Blog
            </Link>
            {user && (
              <Link href="/profile" className="text-white hover:text-indigo-200 transition-colors duration-200 relative">
                My
                <span className="absolute -top-2 -right-6 px-1.5 py-0.5 text-[10px] font-bold bg-yellow-400 text-indigo-900 rounded-full uppercase leading-none">new</span>
              </Link>
            )}
          </div>

          <div className="hidden md:flex items-center ml-4">
            {user ? <UserProfile /> : <LoginButton />}
          </div>

          <div className="md:hidden flex items-center">
            <button
              onClick={toggleMenu}
              className="text-white p-2 rounded-md hover:bg-indigo-700 focus:outline-none"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-indigo-700">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <Link
              href="/"
              className="block px-3 py-2 rounded-md text-white hover:bg-indigo-600"
              onClick={() => setIsMenuOpen(false)}
            >
              Home
            </Link>
            <Link
              href="/translators"
              className="block px-3 py-2 rounded-md text-white hover:bg-indigo-600"
              onClick={() => setIsMenuOpen(false)}
            >
              All Translators
            </Link>
            <Link
              href="/all-languages"
              className="block px-3 py-2 rounded-md text-white hover:bg-indigo-600"
              onClick={() => setIsMenuOpen(false)}
            >
              All Languages
            </Link>
            <Link
              href="/create"
              className="block px-3 py-2 rounded-md text-white hover:bg-indigo-600"
              onClick={() => setIsMenuOpen(false)}
            >
              Create Your Own
              <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-yellow-400 text-indigo-900 rounded-full uppercase leading-none align-top -mt-1 inline-block">new</span>
            </Link>
            <Link
              href="/search"
              className="block px-3 py-2 rounded-md text-white hover:bg-indigo-600"
              onClick={() => setIsMenuOpen(false)}
            >
              Search
            </Link>
            <Link
              href="/blog"
              className="block px-3 py-2 rounded-md text-white hover:bg-indigo-600"
              onClick={() => setIsMenuOpen(false)}
            >
              Blog
            </Link>

            {user && (
              <Link
                href="/profile"
                className="block px-3 py-2 rounded-md text-white hover:bg-indigo-600"
                onClick={() => setIsMenuOpen(false)}
              >
                My
                <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-yellow-400 text-indigo-900 rounded-full uppercase leading-none align-top -mt-1 inline-block">new</span>
              </Link>
            )}

            <div className="px-3 py-2">
              {user ? <UserProfile /> : <LoginButton />}
            </div>
          </div>
        </div>
      )}
    </nav>
    </>
  );
};

export default Navbar;
