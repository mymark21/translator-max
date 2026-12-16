import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="bg-white py-16 sm:py-20 border-b border-slate-200/80">
      <div className="page-container">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 leading-tight">
            Free AI Translator - Instant & Accurate Translation
          </h1>
          <p className="text-xl mb-8 text-slate-600">
            Experience the power of our advanced AI translator with instant, accurate translations across 65+ languages. 
            Auto-detect source languages and get reliable results in seconds.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link
              href="/translators"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl shadow-sm transition-colors duration-200"
            >
              Explore Translators
            </Link>
            <Link
              href="/create"
              className="bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 px-6 py-3 rounded-xl transition-colors duration-200"
            >
              Create Your Own
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}