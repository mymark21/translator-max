import { Sparkles, Languages, PenTool } from "lucide-react";

export default function FeaturesSection() {
  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Why Choose Our AI Translator?</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Advanced AI translator technology combined with creative text transformation tools for all your language needs!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-indigo-50 p-8 rounded-lg text-center">
            <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Languages size={28} className="text-white" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">AI Translator + 100+ Tools</h3>
            <p className="text-gray-600">
              Advanced AI translator for 60+ languages plus creative text transformation tools!
            </p>
          </div>

          <div className="bg-purple-50 p-8 rounded-lg text-center">
            <div className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <PenTool size={28} className="text-white" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Create Your Own</h3>
            <p className="text-gray-600">
              Can't find what you're looking for? Build your own custom translator in minutes!
            </p>
          </div>

          <div className="bg-pink-50 p-8 rounded-lg text-center">
            <div className="w-16 h-16 bg-pink-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Sparkles size={28} className="text-white" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Share & Enjoy</h3>
            <p className="text-gray-600">
              Share your translations with friends and discover new ways to express yourself!
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}