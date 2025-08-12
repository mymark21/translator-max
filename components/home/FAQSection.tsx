export default function FAQSection() {
  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Frequently Asked Questions</h2>
          <p className="text-xl text-gray-600">
            Everything you need to know about using Translator Max
          </p>
        </div>

        <div className="space-y-8">
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">How do I use the translators?</h3>
            <p className="text-gray-700">
              Simply select any translator from our collection, enter your text in the input field, and get instant results. 
              Most translators work in real-time as you type, providing immediate feedback and transformations.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Are the translations accurate?</h3>
            <p className="text-gray-700">
              Our translators use carefully crafted algorithms and character mappings to ensure consistent, reliable results. 
              For encoding/decoding tools, accuracy is guaranteed. For creative and stylistic transformations, results are 
              optimized for readability and visual appeal.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Can I create my own translator?</h3>
            <p className="text-gray-700">
              Yes! Our platform allows you to create custom translators with your own rules and character mappings. 
              You can define input-output patterns, create unique transformations, and share them with the community.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Is there a character limit?</h3>
            <p className="text-gray-700">
              Most translators can handle texts up to 10,000 characters. For longer texts or bulk processing, 
              consider breaking your content into smaller segments or contact us for enterprise solutions.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Do you support multiple languages?</h3>
            <p className="text-gray-700">
              Yes, our translators work with most Unicode-supported languages and character sets. Whether you're working 
              with English, Chinese, Arabic, or any other language, our tools can process and transform your text effectively.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Is my data secure?</h3>
            <p className="text-gray-700">
              We prioritize your privacy and security. Text entered into our translators is processed client-side when possible, 
              and any server processing is done without storing your data. We don't track, save, or share your input text.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}