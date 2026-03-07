'use client';

import Link from "next/link";
import { useState, useEffect } from "react";
import TranslatorCard from "@/components/TranslatorCard";
import { Translator } from "@/types";

// Function to shuffle array and get random items
const getRandomTranslators = (translators: Translator[], count: number): Translator[] => {
  const shuffled = [...translators].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

export default function AllTranslatorsPreview() {
  const [randomTranslators, setRandomTranslators] = useState<Translator[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/translators?limit=30');
        const data = await res.json() as { translators?: Translator[] };
        const list: Translator[] = data?.translators || [];
        const selected = getRandomTranslators(list, Math.min(30, list.length));
        setRandomTranslators(selected);
      } catch (e) {
        setRandomTranslators([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  if (isLoading) {
    return (
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading translators...</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Discover All Our Translators</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Browse through our extensive collection of unique text transformation tools. Here's a random selection from our library.
          </p>
        </div>

        {randomTranslators.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12">
              {randomTranslators.map((translator) => (
                <TranslatorCard key={translator.id} translator={translator} />
              ))}
            </div>

            <div className="text-center">
              <div className="mb-4">
                <p className="text-gray-600 mb-6">This is just a sample!</p>
              </div>
              <Link
                href="/translators"
                className="inline-block bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-4 rounded-lg font-medium hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1"
              >
                View All Translators →
              </Link>
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600 mb-6">No translators available at the moment.</p>
            <Link
              href="/translators"
              className="inline-block bg-indigo-600 text-white px-6 py-3 rounded-md hover:bg-indigo-700 transition-colors duration-200"
            >
              Visit Translators Page
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
