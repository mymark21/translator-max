import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy - Translator Max',
  description: 'Learn about how we collect, use, and protect your personal information.',
};

export default function PrivacyPolicyPage() {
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
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Privacy Policy</h1>
          
          <div className="prose max-w-none">
            <p className="text-gray-600 mb-6">Last updated: March 15, 2025</p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">1. Introduction</h2>
              <p className="text-gray-700 mb-4">
                Welcome to Translator Max ("we," "our," or "us"). We are committed to protecting your privacy and ensuring you have a positive experience on our website at translatormax.com.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">2. Information We Collect</h2>
              <p className="text-gray-700 mb-4">We collect the following types of information:</p>
              <ul className="list-disc pl-6 text-gray-700 mb-4">
                <li>
                  <strong>Personal Information:</strong> When you create a custom translator or leave comments, we may collect your name and email address.
                </li>
                <li>
                  <strong>Usage Data:</strong> We collect information about how you interact with our website, including the pages you visit and the features you use.
                </li>
                <li>
                  <strong>Translation Content:</strong> The text you input for translation is processed to provide our service but is not stored permanently.
                </li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">3. How We Use Your Information</h2>
              <p className="text-gray-700 mb-4">We use your information for the following purposes:</p>
              <ul className="list-disc pl-6 text-gray-700 mb-4">
                <li>To provide and improve our translation services</li>
                <li>To respond to your comments and questions</li>
                <li>To send you updates about new features or translators (if you've opted in)</li>
                <li>To analyze usage patterns and improve our website</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">4. Contact Us</h2>
              <p className="text-gray-700 mb-4">
                If you have any questions about this Privacy Policy, please contact us at:{' '}
                <a href="mailto:hello@translatormax.com" className="text-indigo-600 hover:text-indigo-800">
                  hello@translatormax.com
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
