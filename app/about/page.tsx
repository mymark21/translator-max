import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Languages, Heart, Users } from 'lucide-react';
import { Metadata } from 'next';
import { SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'About Us - Translator Max',
  description: 'Learn about Translator Max, our mission, values, and the team behind the platform.',
  alternates: {
    canonical: `${SITE_URL}/about`,
  },
};

export default function AboutPage() {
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
          <h1 className="text-3xl font-bold text-slate-900 mb-8 text-center">About Us</h1>
          
          <div className="space-y-8">
            {/* Section 1 */}
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 bg-indigo-100 p-3 rounded-full">
                <svg className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-800 mb-2">Creative Language Playground</h2>
                <p className="text-slate-700">
                  Welcome to TranslatorMax, where language meets creativity and fun! We're not your average translation site. 
                  While traditional translation helps you understand different languages, TranslatorMax is designed to help you 
                  play with language.
                </p>
              </div>
            </div>
            
            {/* Section 2 */}
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 bg-indigo-100 p-3 rounded-full">
                <svg className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-800 mb-2">Our Mission</h2>
                <p className="text-slate-700">
                  Our mission is to make online communication more engaging, creative, and personal. We believe that language 
                  is a vibrant, living thing, and there's immense joy in bending the rules, exploring different styles, and 
                  adding your own unique flair to messages.
                </p>
              </div>
            </div>
            
            {/* Section 3 */}
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 bg-indigo-100 p-3 rounded-full">
                <svg className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-800 mb-2">Community Powered</h2>
                <p className="text-slate-700">
                  TranslatorMax is built on the power of community. We encourage users to dive in, experiment with the existing tools, 
                  and even create and share their own custom translators. Join us and discover a new dimension of online expression!
                </p>
              </div>
            </div>
            
            {/* Call to Action */}
            <div className="mt-12 text-center">
              <a 
                href="http://localhost:3000/translators" 
                className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Explore All Translators
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
