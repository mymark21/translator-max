export default function TechnicalFeaturesSection() {
  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Technical Features & Advantages</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Built with modern technology for optimal performance and reliability
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">⚡</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Real-time Processing</h3>
            <p className="text-gray-700 text-sm">
              Instant translations as you type with optimized algorithms for speed
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">🛡️</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Privacy First</h3>
            <p className="text-gray-700 text-sm">
              Client-side processing ensures your data never leaves your device
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">🎯</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">High Accuracy</h3>
            <p className="text-gray-700 text-sm">
              Carefully crafted algorithms ensure consistent, reliable results
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">📱</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Mobile Optimized</h3>
            <p className="text-gray-700 text-sm">
              Fully responsive design works perfectly on all devices
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}