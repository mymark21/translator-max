import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Languages, Heart, Users } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About Us - Translator Max',
  description: 'Learn about Translator Max, our mission, values, and the team behind the platform.',
};

export default function AboutPage() {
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
          <h1 className="text-3xl font-bold text-gray-900 mb-6">About Us</h1>
          
          <div className="prose max-w-none">
            <section className="mb-12">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Our Story</h2>
              <p className="text-gray-700 mb-6">
                Translator Max began with a simple idea: make language exploration fun and accessible to everyone. 
                What started as a passion project has grown into a vibrant community of language enthusiasts, 
                creative writers, and curious minds from around the world.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Our Mission</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto mb-4 bg-indigo-100 rounded-full flex items-center justify-center">
                    <Languages className="w-6 h-6 text-indigo-600" />
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-2">Inspire Creativity</h3>
                  <p className="text-gray-600">Transform ordinary communication into extraordinary expressions</p>
                </div>
                
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto mb-4 bg-pink-100 rounded-full flex items-center justify-center">
                    <Heart className="w-6 h-6 text-pink-600" />
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-2">Foster Community</h3>
                  <p className="text-gray-600">Build connections through shared language experiences</p>
                </div>
                
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto mb-4 bg-purple-100 rounded-full flex items-center justify-center">
                    <Users className="w-6 h-6 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-2">Empower Users</h3>
                  <p className="text-gray-600">Enable everyone to create and share their unique voice</p>
                </div>
              </div>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Our Values</h2>
              <ul className="space-y-4 text-gray-700">
                <li className="flex items-start">
                  <span className="font-semibold mr-2">Creativity First:</span>
                  We believe in the power of creative expression and its ability to bring people together.
                </li>
                <li className="flex items-start">
                  <span className="font-semibold mr-2">Community Driven:</span>
                  Our platform grows and evolves based on our users' ideas and feedback.
                </li>
                <li className="flex items-start">
                  <span className="font-semibold mr-2">Inclusive Design:</span>
                  We strive to make our tools accessible and enjoyable for everyone.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Contact Us</h2>
              <p className="text-gray-700 mb-4">
                Have questions or suggestions? We'd love to hear from you! Reach out to us at{' '}
                <a href="mailto:hello@translatormax.com" className="text-indigo-600 hover:text-indigo-800">
                  hello@translatormax.com
                </a>
              </p>
              <p className="text-gray-700">
                Visit us at{' '}
                <a href="https://translatormax.com" className="text-indigo-600 hover:text-indigo-800">
                  translatormax.com
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
