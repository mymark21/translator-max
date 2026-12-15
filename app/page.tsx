import type { Metadata } from "next";
import LanguageTranslator from "@/components/LanguageTranslator";
import HomeJsonLd from "@/components/seo/HomeJsonLd";
// Homepage comment section disabled on 2026-11-18; other pages still use it.
// import LazyCommentSection from "@/components/LazyCommentSection";
import AboutSection from "@/components/home/AboutSection";
import FeaturesSection from "@/components/home/FeaturesSection";
import TranslationTypesSection from "@/components/home/TranslationTypesSection";
import UseCasesSection from "@/components/home/UseCasesSection";
import FeaturedTranslatorsSection from "@/components/home/FeaturedTranslatorsSection";
import ComparisonSection from "@/components/home/ComparisonSection";
import FAQSection from "@/components/home/FAQSection";
import BlogSection from "@/components/home/BlogSection";
import TechnicalFeaturesSection from "@/components/home/TechnicalFeaturesSection";
import CTASection from "@/components/home/CTASection";
import AllTranslatorsPreview from "@/components/home/AllTranslatorsPreview";
import PopularLanguagePairs from "@/components/home/PopularLanguagePairs";
import HomePricingSection from "@/components/home/HomePricingSection";
import AdSlot from "@/components/ads/AdSlot";
import DesktopLeftAdRail from "@/components/ads/DesktopLeftAdRail";
import ProCompanionCard from "@/components/ads/ProCompanionCard";
import { AD_CONFIG } from "@/lib/adConfig";
import { SITE_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Free AI Translator - 65+ Languages, Tone Control & PDF Translation | Translator Max",
  description:
    "Translate text, voice, PDF, Markdown, and TXT across 65+ languages with 5 free AI tones, context hints, and instant streaming.",
  alternates: {
    canonical: `${SITE_URL}/`,
  },
  openGraph: {
    title: "Free AI Translator - 65+ Languages, Tone Control & PDF Translation | Translator Max",
    description:
      "Translate text, voice, PDF, Markdown, and TXT across 65+ languages with 5 free AI tones, context hints, and instant streaming.",
    url: `${SITE_URL}/`,
    type: "website",
  },
};

export default function Home() {
  return (
    <div className="bg-gray-50">
      <HomeJsonLd />
      {/* Language Translator Section */}
      <section id="language-translator" className="bg-white pt-4 sm:pt-5 pb-10 sm:pb-14 border-b border-slate-200/80">
        <div className="max-w-7xl 2xl:max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="xl:flex xl:items-start xl:gap-6">
            {/* Wide-desktop (>=1536px) sticky left 300x600 companion ad rail */}
            <DesktopLeftAdRail />

            {/* Primary interaction workspace */}
            <div className="w-full xl:flex-1 min-w-0">
              <div className="mb-3 sm:mb-4 text-center">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 mb-1 tracking-tight">
                  Free AI Translator — Fast, Natural &amp; Context-Aware
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl mx-auto">
                  65+ languages with instant streaming, 5 AI tones, voice playback, and layout-preserving PDF, Markdown &amp; TXT file translation.
                </p>
              </div>
              <LanguageTranslator />
              <AdSlot
                slot={AD_CONFIG.SLOTS.HOME_AFTER_TOOL}
                format="auto"
                minHeight={100}
                minHeightClassName="min-h-[250px] sm:min-h-[100px]"
                className="mt-3 mb-5 sm:mt-4 sm:mb-6"
              />
            </div>

            {/* Right column: sticky companion Pro CTA + 300x600 skyscraper on xl+ desktop (≥1280px) */}
            <aside className="hidden xl:block w-full xl:w-[310px] shrink-0 xl:sticky xl:top-20">
              <ProCompanionCard placement="home_sidebar" />
              <AdSlot
                slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR}
                format="vertical"
                minHeight={600}
                responsive={false}
              />
            </aside>
          </div>
        </div>
      </section>
      <div className="cv-auto">
        <AllTranslatorsPreview />
        <PopularLanguagePairs />
        <ComparisonSection />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <AdSlot slot={AD_CONFIG.SLOTS.HOME_MID_CONTENT} format="auto" minHeight={120} />
        </div>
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
    </div>
  );
}
