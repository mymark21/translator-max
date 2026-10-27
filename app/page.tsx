import LanguageTranslator from "@/components/LanguageTranslator";
import CommentSection from "@/components/CommentSection";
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
import PopularLanguagePairs from "@/components/home/PopularLanguagePairs";
import HomePricingSection from "@/components/home/HomePricingSection";
import AdSlot from "@/components/ads/AdSlot";
import ProCard from "@/components/ads/ProCard";
import { AD_CONFIG } from "@/lib/adConfig";

export default function Home() {
  return (
    <div className="bg-gray-50">
      {/* Language Translator Section */}
      <section id="language-translator" className="bg-white pt-6 sm:pt-8 pb-16 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:flex lg:items-start lg:gap-8">
            {/* Left column: F-shape primary interaction area (~75%) */}
            <div className="w-full lg:flex-1 min-w-0">
              <div className="mb-6">
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1.5 tracking-tight">
                  Free AI Translator - Fast &amp; Accurate Online Translation
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                  Instant, accurate translation across 60+ languages with smart auto-detection and reliable AI technology.
                </p>
              </div>
              <LanguageTranslator />
              <div className="mt-6 sm:mt-8">
                <CommentSection />
              </div>
              <AdSlot slot={AD_CONFIG.SLOTS.HOME_AFTER_TOOL} minHeight={250} className="my-8 lg:hidden" />
            </div>

            {/* Right column: sticky companion ad (~25%) */}
            <aside className="hidden lg:block w-full lg:w-[320px] shrink-0 lg:sticky lg:top-24">
              <ProCard className="mb-4" />
              <AdSlot 
                slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR} 
                format="rectangle" 
                minHeight={250} 
                responsive={false}
              />
            </aside>
          </div>
        </div>
      </section>
      
      <PopularLanguagePairs />
      <AllTranslatorsPreview />
      <AboutSection />
      <FeaturesSection />
      <TranslationTypesSection />
      <HomePricingSection />
      <UseCasesSection />
      <FeaturedTranslatorsSection />
      <FAQSection />
      <BlogSection />
      <TechnicalFeaturesSection />
      <CTASection />
    </div>
  );
}
