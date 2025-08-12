export default function AboutSection() {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">What is Translator Max?</h2>
          <div className="prose prose-lg max-w-none text-gray-700">
            <p className="mb-6">
              Translator Max is a comprehensive collection of specialized text transformation tools that go far beyond traditional language translation. 
              Our platform features over 100+ unique translators designed to convert regular text into creative formats, codes, symbols, and stylized expressions.
            </p>
            <p className="mb-6">
              Unlike conventional translation services that focus solely on converting between human languages, Translator Max specializes in 
              transforming text into various creative formats including emoji sequences, binary code, morse code, ASCII art, stylized fonts, 
              fictional languages, and much more. Whether you're looking to encode a secret message, create eye-catching social media content, 
              or simply have fun with text transformation, our tools provide instant, accurate results.
            </p>
            <p className="mb-6">
              Each translator on our platform is carefully crafted with specific algorithms and character mappings to ensure consistent, 
              reliable transformations. From practical applications like generating QR codes to playful conversions like pirate speak or 
              backwards text, Translator Max serves both professional and entertainment purposes.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}