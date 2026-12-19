import type { Metadata } from "next";
import LanguageTranslator from "@/components/LanguageTranslator";
import HomeJsonLd from "@/components/seo/HomeJsonLd";
// Homepage comment section disabled on 2026-11-18; other pages still use it.
// import LazyCommentSection from "@/components/LazyCommentSection";
import ComparisonSection from "@/components/home/ComparisonSection";
import FAQSection from "@/components/home/FAQSection";
import BlogSection from "@/components/home/BlogSection";
import CTASection from "@/components/home/CTASection";
import AllTranslatorsPreview from "@/components/home/AllTranslatorsPreview";
import PopularLanguagePairs from "@/components/home/PopularLanguagePairs";
import HomePricingSection from "@/components/home/HomePricingSection";
import AdSlot from "@/components/ads/AdSlot";
import ToolPageLayout from "@/components/layout/ToolPageLayout";
import { AD_CONFIG, AD_SIZES } from "@/lib/adConfig";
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
    <div className="bg-slate-50">
      <HomeJsonLd />
      <ToolPageLayout
        headerAlign="center"
        header={
          <>
            <h1 className="text-xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-1.5 sm:mb-2 tracking-tight leading-snug">
              Free AI Translator — Fast, Natural &amp; Context-Aware
            </h1>
            <p className="text-xs sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto line-clamp-2 sm:line-clamp-none">
              65+ languages with instant streaming, 5 AI tones, voice playback, and layout-preserving PDF, Markdown &amp; TXT file translation.
            </p>
          </>
        }
        beforeToolAd={{ slot: AD_CONFIG.SLOTS.TRANSLATOR_BEFORE_TOOL, sizes: AD_SIZES.TOP_STRIP }}
        belowFold={
          <div className="cv-auto bg-slate-50">
            <AllTranslatorsPreview />
            <PopularLanguagePairs />
            <ComparisonSection />
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex justify-center">
              <AdSlot slot={AD_CONFIG.SLOTS.HOME_MID_CONTENT} sizes={AD_SIZES.BANNER} />
            </div>
            <HomePricingSection />
            <FAQSection />
            <BlogSection />
            <CTASection />
          </div>
        }
      >
        <LanguageTranslator />
      </ToolPageLayout>
    </div>
  );
}
