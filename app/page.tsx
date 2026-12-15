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
      <section id="language-translator" className="bg-white pt-4 sm:pt-5 pb-12 sm:pb-16 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:flex lg:items-start lg:gap-8">
            {/* Left column: F-shape primary interaction area (~75%) */}
            <div className="w-full lg:flex-1 min-w-0">
              <div className="mb-3 sm:mb-4 text-center">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 mb-1 tracking-tight">
                  Free AI Translator — Fast, Natural &amp; Context-Aware
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl mx-auto">
                  65+ languages with instant streaming, 5 AI tones, voice playback, and layout-preserving PDF, Markdown &amp; TXT file translation.
                </p>
              </div>
              <LanguageTranslator />
              {/*
                Homepage comment section removed on 2026-11-18.
                Other pages (translator/[id], lang/[slug]) still render it.
                Restore by uncommenting this block and the import at the top.
              <div className="mt-6 sm:mt-8">
                <LazyCommentSection />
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
      <div className="cv-auto">
        <AllTranslatorsPreview />
        <PopularLanguagePairs />
        <ComparisonSection />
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
