import Image from "next/image";
import Link from "next/link";
import { Sparkles, Languages, PenTool } from "lucide-react";
import TranslatorCard from "../components/TranslatorCard";
import { featuredTranslators } from "../data/translators";

export default function Home() {
  return (
    <div className="bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
              Your Gateway to Endless Language Adventures
            </h1>
            <p className="text-xl mb-8 text-indigo-100">
              At Translator Max, we transform ordinary words into extraordinary expressions.
              Dive into a world where creativity meets language—explore, create, and share your unique voice.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link
                href="/translators"
                className="bg-white text-indigo-700 hover:bg-indigo-100 px-6 py-3 rounded-md font-medium transition-colors duration-200"
              >
                Explore Translators
              </Link>
              <Link
                href="/create"
                className="bg-transparent border-2 border-white text-white hover:bg-white/10 px-6 py-3 rounded-md font-medium transition-colors duration-200"
              >
                Create Your Own
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Why Translator Max?</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              We're not just another translation service - we're a playground for language lovers!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-indigo-50 p-8 rounded-lg text-center">
              <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Languages size={28} className="text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">100+ Translators</h3>
              <p className="text-gray-600">
                From fictional languages to fun expressions, we have something for everyone!
              </p>
            </div>

            <div className="bg-purple-50 p-8 rounded-lg text-center">
              <div className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <PenTool size={28} className="text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Create Your Own</h3>
              <p className="text-gray-600">
                Can't find what you're looking for? Build your own custom translator in minutes!
              </p>
            </div>

            <div className="bg-pink-50 p-8 rounded-lg text-center">
              <div className="w-16 h-16 bg-pink-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles size={28} className="text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Share & Enjoy</h3>
              <p className="text-gray-600">
                Share your translations with friends and discover new ways to express yourself!
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Translators */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Featured Translators</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Explore our most popular and creative translation tools
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredTranslators.slice(0, 3).map((translator) => (
              <TranslatorCard key={translator.id} translator={translator} />
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              href="/translators"
              className="inline-block bg-indigo-600 text-white px-6 py-3 rounded-md hover:bg-indigo-700 transition-colors duration-200"
            >
              View All Translators
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-pink-500 to-purple-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-6">Ready to create your own translator?</h2>
          <p className="text-xl mb-8 max-w-3xl mx-auto">
            Can't find what you're looking for? Build your own custom translator in minutes and share it with the world!
          </p>
          <Link
            href="/create"
            className="inline-block bg-white text-purple-700 px-8 py-4 rounded-md font-medium hover:bg-purple-50 transition-colors duration-200 text-lg"
          >
            Start Creating
          </Link>
        </div>
      </section>
    </div>
  );
}
