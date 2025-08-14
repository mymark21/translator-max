import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
            Free AI Translator - Instant & Accurate Translation
          </h1>
          <p className="text-xl mb-8 text-indigo-100">
            Experience the power of our advanced AI translator with instant, accurate translations across 60+ languages. 
            Auto-detect source languages and get reliable results in seconds.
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
  );
}