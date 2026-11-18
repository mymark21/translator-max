import LanguageTranslator from "@/components/LanguageTranslator";
// Homepage comment section disabled on 2026-11-18; other pages still use it.
// import CommentSection from "@/components/CommentSection";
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
import { AD_CONFIG } from "@/lib/adConfig";

export default function Home() {
  return (
    <div className="bg-gray-50">
      {/* Language Translator Section */}
      <section id="language-translator" className="bg-white pt-5 sm:pt-6 pb-16 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:flex lg:items-start lg:gap-8">
            {/* Left column: F-shape primary interaction area (~75%) */}
            <div className="w-full lg:flex-1 min-w-0">
              <div className="mb-4 text-center">
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1 tracking-tight">
                  Free AI Translator - Fast &amp; Accurate Online Translation
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed max-w-3xl mx-auto">
                  Instant, accurate translation across 60+ languages with smart auto-detection and reliable AI technology.
                </p>
              </div>
              <LanguageTranslator />
              {/*
                Homepage comment section removed on 2026-11-18.
                Other pages (translator/[id], lang/[slug]) still render it.
                Restore by uncommenting this block and the import at the top.
              <div className="mt-6 sm:mt-8">
                <CommentSection />
              </div>
              */}
              <AdSlot slot={AD_CONFIG.SLOTS.HOME_AFTER_TOOL} minHeight={100} className="my-8 lg:hidden" />
            </div>

            {/*
              Right column: sticky companion ad — temporarily removed on 2026-11-18.
              Only this right-side placement is disabled; the mobile AdSlot above
              (lg:hidden) and every other ad slot on the site are untouched.
              Restore by uncommenting the <aside> block below.
            <aside className="hidden lg:block w-full lg:w-[320px] shrink-0 lg:sticky lg:top-24">
              <AdSlot
                slot={AD_CONFIG.SLOTS.HOME_AFTER_TOOL}
                format="vertical"
                minHeight={600}
              />
            </aside>
            */}
          </div>
        </div>
      </section>
      
      <AllTranslatorsPreview />
      <PopularLanguagePairs />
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
