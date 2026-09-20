import Link from "next/link";

export default function CTASection() {
  return (
    <section className="py-16 bg-slate-50 border-t border-slate-200/80">
      <div className="max-w-5xl mx-auto px-4">
        <div className="rounded-3xl bg-white border border-slate-200/80 p-10 sm:p-12 text-center shadow-sm">
          <h2 className="text-3xl font-bold text-slate-900 mb-6">Ready to create your own translator?</h2>
          <p className="text-xl mb-8 max-w-3xl mx-auto text-slate-600">
            Can't find what you're looking for? Build your own custom translator in minutes and share it with the world!
          </p>
          <Link
            href="/create"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl text-lg transition-colors duration-200"
          >
            Start Creating
          </Link>
        </div>
      </div>
    </section>
  );
}