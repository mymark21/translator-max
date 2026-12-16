import { InstantLink } from "@/components/ui";

export default function CTASection() {
  return (
    <section className="py-16 bg-slate-50 border-t border-slate-200/80">
      <div className="page-container">
        <div className="rounded-3xl bg-white border border-slate-200/80 p-10 sm:p-12 text-center shadow-sm">
          <h2 className="text-3xl font-bold text-slate-900 mb-6">Ready to create your own translator?</h2>
          <p className="text-xl mb-8 max-w-3xl mx-auto text-slate-600">
            Can&apos;t find what you&apos;re looking for? Build your own custom translator in minutes and share it with the world!
          </p>
          <InstantLink
            href="/create"
            className="inline-flex items-center justify-center rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-7 py-3.5 text-base font-semibold shadow-sm transition-colors duration-200"
          >
            Start Creating
          </InstantLink>
        </div>
      </div>
    </section>
  );
}
