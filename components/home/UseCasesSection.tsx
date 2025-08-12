export default function UseCasesSection() {
  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Real-World Use Cases</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            See how professionals and enthusiasts use Translator Max
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <div className="bg-white p-8 rounded-lg shadow-sm">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Social Media Managers</h3>
            <p className="text-gray-700 mb-4">
              Create eye-catching posts with stylized fonts and emoji translations. Stand out in crowded social feeds 
              with unique text formatting that captures audience attention and increases engagement rates.
            </p>
            <div className="bg-gray-50 p-4 rounded text-sm text-gray-600">
              <strong>Example:</strong> "𝕃𝕠𝕠𝔨 𝕒𝔱 𝕞𝔶 𝔞𝔪𝔞𝔷𝔦𝐧𝔤 𝔫𝔢𝔴 𝔱𝔯𝔞𝔫𝔰𝔩𝔞𝔱𝔦𝔬𝔫! 🚀✨"
            </div>
          </div>
          
          <div className="bg-white p-8 rounded-lg shadow-sm">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Developers & Programmers</h3>
            <p className="text-gray-700 mb-4">
              Quickly encode and decode data, generate test strings, and format code snippets. Perfect for debugging, 
              data analysis, and creating documentation with properly formatted examples.
            </p>
            <div className="bg-gray-50 p-4 rounded text-sm text-gray-600">
              <strong>Example:</strong> Convert "Hello World" to Base64: "SGVsbG8gV29ybGQ="
            </div>
          </div>
          
          <div className="bg-white p-8 rounded-lg shadow-sm">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Educators & Students</h3>
            <p className="text-gray-700 mb-4">
              Make learning fun with creative text transformations. Teach coding concepts, cryptography, and language 
              patterns through interactive text manipulation exercises and engaging visual representations.
            </p>
            <div className="bg-gray-50 p-4 rounded text-sm text-gray-600">
              <strong>Example:</strong> Teaching Morse Code: "HELLO" becomes ".... . .-.. .-.. ---"
            </div>
          </div>
          
          <div className="bg-white p-8 rounded-lg shadow-sm">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Content Creators</h3>
            <p className="text-gray-700 mb-4">
              Generate unique content for videos, blogs, and presentations. Create mysterious codes for puzzle games, 
              stylized titles for thumbnails, and engaging text effects that captivate audiences.
            </p>
            <div className="bg-gray-50 p-4 rounded text-sm text-gray-600">
              <strong>Example:</strong> Create backwards text for mystery reveals: "terces ruoy" (your secret)
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}