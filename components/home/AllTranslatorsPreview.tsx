'use client';

import Link from "next/link";
import { useState, useEffect } from "react";
import { Translator } from "@/types";
import { buildTranslatorUrl, DEFAULT_TRANSLATOR_LOCALE } from "@/lib/translatorLocalesCore";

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
      } catch {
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
        <div className="page-container">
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
      <div className="page-container">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Discover All Our Translators</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Browse through our extensive collection of unique text transformation tools. Here's a random selection from our library.
          </p>
        </div>

        {randomTranslators.length > 0 ? (
          <>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-3 mb-12">
              {randomTranslators.map((translator) => (
                <li key={translator.id} className="min-w-0">
                  <Link
                    href={buildTranslatorUrl(translator.id, DEFAULT_TRANSLATOR_LOCALE)}
                    className="text-sm text-blue-600 hover:text-blue-800 hover:underline break-words"
                  >
                    {translator.name}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="text-center">
              <div className="mb-4">
                <p className="text-gray-600 mb-6">This is just a sample!</p>
              </div>
              <Link
                href="/translators"
                className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-lg font-medium shadow-sm transition-all duration-200 text-lg hover:shadow-md transform hover:-translate-y-1"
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
