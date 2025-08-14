import HeroSection from "@/components/home/HeroSection";
import LanguageTranslator from "@/components/LanguageTranslator";
import AboutSection from "@/components/home/AboutSection";
import FeaturesSection from "@/components/home/FeaturesSection";
import TranslationTypesSection from "@/components/home/TranslationTypesSection";
import UseCasesSection from "@/components/home/UseCasesSection";
import FeaturedTranslatorsSection from "@/components/home/FeaturedTranslatorsSection";
import FAQSection from "@/components/home/FAQSection";
import BlogSection from "@/components/home/BlogSection";
import TechnicalFeaturesSection from "@/components/home/TechnicalFeaturesSection";
import CTASection from "@/components/home/CTASection";
import AllTranslatorsPreview from "@/components/home/AllTranslatorsPreview";

export default function Home() {
  return (
    <div className="bg-gray-50">
      <HeroSection />
      
      {/* Language Translator Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Universal Language Translator
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Translate between any languages instantly with our AI-powered translation tool. 
              Auto-detect source languages or choose from over 60 supported languages.
            </p>
          </div>
          <LanguageTranslator />
        </div>
      </section>
      
      <AllTranslatorsPreview />
      <AboutSection />
      <FeaturesSection />
      <TranslationTypesSection />
      <UseCasesSection />
      <FeaturedTranslatorsSection />
      <FAQSection />
      <BlogSection />
      <TechnicalFeaturesSection />
      <CTASection />
    </div>
  );
}