import Link from "next/link";

export default function BlogSection() {
  return (
    <section className="py-16 bg-white">
      <div className="page-container">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Translation Tips & Insights</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Learn from our experts and improve your translation skills
          </p>
        </div>

        <div className="space-y-8 mb-8">
          <div className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-200">
            <div className="md:flex">
              <div className="md:w-1/3">
                <img 
                  src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=640&h=320&fit=crop&auto=format&q=70" 
                  alt="AI Translation Tools"
                  width={640}
                  height={320}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-48 md:h-full object-cover"
                />
              </div>
              <div className="md:w-2/3 p-8">
                <div className="flex items-center mb-2">
                  <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">Tutorial</span>
                  <span className="text-gray-500 text-sm ml-3">January 15, 2025</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3 hover:text-indigo-600 transition-colors">
                  <Link href="/blog/getting-started-with-ai-translation">Getting Started with AI Translation Tools</Link>
                </h3>
                <p className="text-gray-700 mb-4 leading-relaxed">
                  Discover how to effectively use AI translation tools to improve your workflow and accuracy. Learn the best practices 
                  for leveraging artificial intelligence in translation tasks, understand different AI models, and maximize your productivity.
                </p>
                <div className="flex items-center justify-between">
                  <Link 
                    href="/blog/getting-started-with-ai-translation" 
                    className="text-indigo-600 hover:text-indigo-800 font-medium flex items-center"
                  >
                    Read Full Article →
                  </Link>
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <span>🏷️ AI</span>
                    <span>🏷️ Translation</span>
                    <span>🏷️ Getting Started</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-200">
            <div className="md:flex">
              <div className="md:w-1/3">
                <img 
                  src="https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=640&h=320&fit=crop&auto=format&q=70" 
                  alt="Common Translation Mistakes"
                  width={640}
                  height={320}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-48 md:h-full object-cover"
                />
              </div>
              <div className="md:w-2/3 p-8">
                <div className="flex items-center mb-2">
                  <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">Tips</span>
                  <span className="text-gray-500 text-sm ml-3">January 10, 2025</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3 hover:text-green-600 transition-colors">
                  <Link href="/blog/common-translation-mistakes">5 Common Translation Mistakes and How to Avoid Them</Link>
                </h3>
                <p className="text-gray-700 mb-4 leading-relaxed">
                  Avoid the 5 most common translation mistakes that even experienced professionals make. Learn practical strategies 
                  to improve accuracy and cultural sensitivity in your work, from literal translations to cultural context.
                </p>
                <div className="flex items-center justify-between">
                  <Link 
                    href="/blog/common-translation-mistakes" 
                    className="text-green-600 hover:text-green-800 font-medium flex items-center"
                  >
                    Read Full Article →
                  </Link>
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <span>🏷️ Translation</span>
                    <span>🏷️ Mistakes</span>
                    <span>🏷️ Best Practices</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-200">
            <div className="md:flex">
              <div className="md:w-1/3">
                <img 
                  src="https://images.unsplash.com/photo-1455390582262-044cdead277a?w=640&h=320&fit=crop&auto=format&q=70" 
                  alt="Future of Translation Technology"
                  width={640}
                  height={320}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-48 md:h-full object-cover"
                />
              </div>
              <div className="md:w-2/3 p-8">
                <div className="flex items-center mb-2">
                  <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">Technology</span>
                  <span className="text-gray-500 text-sm ml-3">January 5, 2025</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3 hover:text-blue-600 transition-colors">
                  <Link href="/blog/future-of-translation-technology">The Future of Translation Technology: What to Expect</Link>
                </h3>
                <p className="text-gray-700 mb-4 leading-relaxed">
                  Explore emerging trends and technologies shaping the future of translation. From neural networks to real-time 
                  voice translation, discover what innovations are coming and how they'll impact the industry.
                </p>
                <div className="flex items-center justify-between">
                  <Link 
                    href="/blog/future-of-translation-technology" 
                    className="text-blue-600 hover:text-blue-800 font-medium flex items-center"
                  >
                    Read Full Article →
                  </Link>
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <span>🏷️ Future</span>
                    <span>🏷️ AI</span>
                    <span>🏷️ Technology</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="text-center">
          <Link 
            href="/blog" 
            className="inline-block bg-gray-900 text-white px-6 py-3 rounded-md hover:bg-gray-800 transition-colors duration-200"
          >
            View All Articles
          </Link>
        </div>
      </div>
    </section>
  );
}