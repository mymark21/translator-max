import Link from "next/link";
import { InstantLink } from "@/components/ui";

const POSTS = [
  {
    href: "/blog/getting-started-with-ai-translation",
    image:
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=640&h=320&fit=crop&auto=format&q=70",
    alt: "AI Translation Tools",
    category: "Tutorial",
    categoryClass: "bg-indigo-100 text-indigo-800",
    date: "January 15, 2025",
    title: "Getting Started with AI Translation Tools",
    excerpt:
      "Discover how to effectively use AI translation tools to improve your workflow and accuracy. Learn the best practices for leveraging artificial intelligence in translation tasks, understand different AI models, and maximize your productivity.",
    linkClass: "text-indigo-600 hover:text-indigo-800",
    tags: ["AI", "Translation", "Getting Started"],
  },
  {
    href: "/blog/common-translation-mistakes",
    image:
      "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=640&h=320&fit=crop&auto=format&q=70",
    alt: "Common Translation Mistakes",
    category: "Tips",
    categoryClass: "bg-emerald-100 text-emerald-800",
    date: "January 10, 2025",
    title: "5 Common Translation Mistakes and How to Avoid Them",
    excerpt:
      "Avoid the 5 most common translation mistakes that even experienced professionals make. Learn practical strategies to improve accuracy and cultural sensitivity in your work, from literal translations to cultural context.",
    linkClass: "text-emerald-600 hover:text-emerald-800",
    tags: ["Translation", "Mistakes", "Best Practices"],
  },
  {
    href: "/blog/future-of-translation-technology",
    image:
      "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=640&h=320&fit=crop&auto=format&q=70",
    alt: "Future of Translation Technology",
    category: "Technology",
    categoryClass: "bg-indigo-100 text-indigo-800",
    date: "January 5, 2025",
    title: "The Future of Translation Technology: What to Expect",
    excerpt:
      "Explore emerging trends and technologies shaping the future of translation. From neural networks to real-time voice translation, discover what innovations are coming and how they'll impact the industry.",
    linkClass: "text-indigo-600 hover:text-indigo-800",
    tags: ["Future", "AI", "Technology"],
  },
];

export default function BlogSection() {
  return (
    <section className="py-16 bg-white border-t border-slate-200/80">
      <div className="page-container">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Translation Tips &amp; Insights</h2>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto">
            Learn from our experts and improve your translation skills
          </p>
        </div>

        <div className="space-y-8 mb-8">
          {POSTS.map((post) => (
            <div
              key={post.href}
              className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-200"
            >
              <div className="md:flex">
                <div className="md:w-1/3">
                  <img
                    src={post.image}
                    alt={post.alt}
                    width={640}
                    height={320}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-48 md:h-full object-cover"
                  />
                </div>
                <div className="md:w-2/3 p-8">
                  <div className="flex items-center mb-2">
                    <span className={`${post.categoryClass} text-xs font-medium px-2.5 py-0.5 rounded-full`}>
                      {post.category}
                    </span>
                    <span className="text-slate-500 text-sm ml-3">{post.date}</span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-3 hover:text-indigo-600 transition-colors">
                    <Link href={post.href}>{post.title}</Link>
                  </h3>
                  <p className="text-slate-700 mb-4 leading-relaxed">{post.excerpt}</p>
                  <div className="flex items-center justify-between">
                    <InstantLink
                      href={post.href}
                      className={`${post.linkClass} font-medium flex items-center`}
                    >
                      Read Full Article →
                    </InstantLink>
                    <div className="flex items-center space-x-2 text-sm text-slate-500">
                      {post.tags.map((tag) => (
                        <span key={tag}>🏷️ {tag}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center">
          <InstantLink
            href="/blog"
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 text-white px-7 py-3.5 text-base font-semibold shadow-sm hover:bg-slate-800 transition-colors duration-200"
          >
            View All Articles
          </InstantLink>
        </div>
      </div>
    </section>
  );
}
