export default function TranslationTypesSection() {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">AI Translator & Text Transformation Tools</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Professional AI translator plus comprehensive text transformation tools for every need
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-6 rounded-lg border-2 border-indigo-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">🤖 AI Translator</h3>
            <ul className="text-gray-700 space-y-2">
              <li>• Instant Language Translation</li>
              <li>• 60+ Supported Languages</li>
              <li>• Auto Source Detection</li>
              <li>• High Accuracy AI Models</li>
            </ul>
          </div>
          
          <div className="bg-blue-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Encoding & Codes</h3>
            <ul className="text-gray-700 space-y-2">
              <li>• Binary & Hexadecimal</li>
              <li>• Morse Code</li>
              <li>• Base64 Encoding</li>
              <li>• ROT13 & Caesar Cipher</li>
            </ul>
          </div>
          
          <div className="bg-green-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Visual & Stylized</h3>
            <ul className="text-gray-700 space-y-2">
              <li>• ASCII Art Generator</li>
              <li>• Unicode Fonts & Styles</li>
              <li>• Emoji Translator</li>
              <li>• Symbol Substitution</li>
            </ul>
          </div>
          
          <div className="bg-purple-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Fun & Creative</h3>
            <ul className="text-gray-700 space-y-2">
              <li>• Pirate & Medieval Speak</li>
              <li>• Backwards & Upside Down</li>
              <li>• L33t Speak</li>
              <li>• Fictional Languages</li>
            </ul>
          </div>
          
          <div className="bg-yellow-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Practical Tools</h3>
            <ul className="text-gray-700 space-y-2">
              <li>• QR Code Generator</li>
              <li>• Text Case Converters</li>
              <li>• Character Count & Analysis</li>
              <li>• Format Converters</li>
            </ul>
          </div>
          
          <div className="bg-red-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Social Media</h3>
            <ul className="text-gray-700 space-y-2">
              <li>• Instagram Font Styles</li>
              <li>• Twitter Character Optimizer</li>
              <li>• Hashtag Generators</li>
              <li>• Decorative Text</li>
            </ul>
          </div>
          
          <div className="bg-indigo-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Technical</h3>
            <ul className="text-gray-700 space-y-2">
              <li>• JSON & XML Formatters</li>
              <li>• URL Encoding</li>
              <li>• HTML Entity Converter</li>
              <li>• Regular Expression Tools</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}