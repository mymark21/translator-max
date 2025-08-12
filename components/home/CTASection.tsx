import Link from "next/link";

export default function CTASection() {
  return (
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
  );
}