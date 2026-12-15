import Link from "next/link";
import { listTranslatorsTemp } from "@/lib/translatorTempSource";
import { buildTranslatorUrl, DEFAULT_TRANSLATOR_LOCALE } from "@/lib/translatorLocalesCore";
import type { Translator } from "@/types";

function selectPreviewTranslators(all: Translator[], count: number): Translator[] {
  if (all.length <= count) return all;
  const step = all.length / count;
  const selected: Translator[] = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.min(all.length - 1, Math.floor(i * step));
    selected.push(all[idx]);
  }
  return selected;
}

export default async function AllTranslatorsPreview() {
  const all = await listTranslatorsTemp();
  const previewTranslators = selectPreviewTranslators(all, 30);

  return (
    <section className="py-16 bg-white">
      <div className="page-container">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Discover All Our Translators</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Browse through our extensive collection of unique text transformation tools across {all.length}+ translators.
          </p>
        </div>

        {previewTranslators.length > 0 ? (
          <>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-3 mb-12">
              {previewTranslators.map((translator) => (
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
            <p className="text-gray-600 mb-6">Explore our full translator directory.</p>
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
