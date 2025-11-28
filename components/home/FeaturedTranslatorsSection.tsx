import Link from "next/link";
import TranslatorCard from "@/components/TranslatorCard";
import { listTranslatorsTemp } from "@/lib/translatorTempSource";

export default async function FeaturedTranslatorsSection() {
  const all = await listTranslatorsTemp();
  const featured = all.slice(0, 3);
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Featured Translators</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Explore our most popular and creative translation tools
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {featured.map((translator) => (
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
  );
}
