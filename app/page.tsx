import { headers } from "next/headers";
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
import MobileTopAd from "@/components/ads/MobileTopAd";
import DesktopAdRail from "@/components/ads/DesktopAdRail";
import { AD_CONFIG } from "@/lib/adConfig";

// Crawlers (above all Googlebot, which renders mobile-first) must still receive
// the hero description even though it is hidden for human mobile visitors —
// otherwise the copy would drop out of the mobile index.
const CRAWLER_UA = /googlebot|adsbot-google|mediapartners-google|bingbot|yandex|baiduspider|duckduckbot|slurp|applebot|spider|crawler/i;

const HERO_DESCRIPTION_BASE =
  "text-[13px] sm:text-sm text-slate-600 leading-snug sm:leading-relaxed max-w-3xl";

export default async function Home() {
  const userAgent = (await headers()).get("user-agent") ?? "";
  const heroDescriptionClassName = CRAWLER_UA.test(userAgent)
    ? HERO_DESCRIPTION_BASE
    : `hidden lg:block ${HERO_DESCRIPTION_BASE}`;

  return (
    <div className="bg-gray-50">
      {/* Language Translator Section */}
      <section id="language-translator" className="bg-white pt-3 sm:pt-8 pb-16 border-b border-slate-200/80">
        <div className="page-container min-[1440px]:max-w-[1836px]">
          <div className="flex flex-col lg:flex-row lg:items-stretch gap-8">
            <DesktopAdRail side="left" />

            {/* Left column: F-shape primary interaction area (~75%) */}
            <div className="w-full flex-1 min-w-0">
              <div className="mb-2 sm:mb-6">
                <h1 className="text-lg sm:text-2xl md:text-3xl font-bold text-slate-900 mb-1 sm:mb-1.5 tracking-tight leading-tight">
                  Free AI Translator - Fast &amp; Accurate Online Translation
                </h1>
                <p className={heroDescriptionClassName}>
                  Instant, accurate translation across 60+ languages with smart auto-detection and reliable AI technology.
                </p>
              </div>
              <MobileTopAd />
              <LanguageTranslator />
              <div className="my-6">
                <AdSlot slot={AD_CONFIG.SLOTS.TRANSLATOR_BETWEEN_TOOL_COMMENTS} format="horizontal" minHeight={90} fixedHeight={90} className="w-full" />
              </div>
              <div className="mt-6 sm:mt-8">
                <CommentSection />
              </div>
              <AdSlot slot={AD_CONFIG.SLOTS.HOME_AFTER_TOOL} minHeight={250} fixedHeight={250} className="my-8 lg:hidden" />
            </div>

            <DesktopAdRail />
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
