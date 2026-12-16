import React from 'react';
import Link from 'next/link';
import { Home, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="bg-slate-50 min-h-screen flex items-center justify-center py-16">
      <div className="max-w-md mx-auto px-4 text-center">
        <h1 className="text-6xl font-bold text-indigo-600 mb-4">404</h1>
        <h2 className="text-3xl font-bold text-slate-900 mb-6">Page Not Found</h2>
        
        <p className="text-lg text-slate-600 mb-8">
          Oops! The page you're looking for doesn't exist or has been moved.
        </p>
        
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Link 
            href="/" 
            className="bg-indigo-600 text-white px-6 py-3 rounded-md hover:bg-indigo-700 transition-colors duration-200 flex items-center justify-center"
          >
            <Home size={18} className="mr-2" />
            Back to Home
          </Link>
          
          <Link 
            href="/search" 
            className="bg-slate-200 text-slate-800 px-6 py-3 rounded-md hover:bg-slate-300 transition-colors duration-200 flex items-center justify-center"
          >
            <Search size={18} className="mr-2" />
            Search Translators
          </Link>
        </div>
      </div>
    </div>
  );
}
