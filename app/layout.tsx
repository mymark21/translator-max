import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { Inter, Roboto_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import FontLoader from "../components/FontLoader";
import { AuthProvider } from "../contexts/AuthContext";
import { SubscriptionProvider } from "../contexts/SubscriptionContext";
import AdSenseScript from "@/components/ads/AdSenseScript";
import AD_CONFIG from "@/lib/adConfig";
import PricingModal from "../components/pricing/PricingModal";
import BackToTop from "../components/BackToTop";
import Script from "next/script";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-inter",
  fallback: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "Noto Sans", "sans-serif"],
});

const robotoMono = Roboto_Mono({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-roboto-mono",
  fallback: ["SFMono-Regular", "Menlo", "Monaco", "Consolas", "Liberation Mono", "Courier New", "monospace"],
});

export const metadata: Metadata = {
  title: "AI Translator - Fast & Accurate Language Translation | Translator Max",
  description: "Free AI translator with instant, accurate translations between 60+ languages. Auto-detect source language or choose manually. Fast, reliable AI-powered translation tool.",
  keywords: "translator, language, translation, creative translation, language learning, text transformation",
  authors: [{ name: "Translator Max Team" }],
  creator: "Translator Max",
  publisher: "Translator Max",

  // Google Search Console verification
  verification: {
    google: "eJyditJ05HdG2T6hxBdg50MjlUkdY10v0VB7Xbmd5F4",
  },

  // Open Graph / Facebook
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://translatormax.com",
    title: "AI Translator - Fast & Accurate Language Translation | Translator Max",
    description: "Free AI translator with instant, accurate translations between 60+ languages. Auto-detect source language or choose manually. Fast, reliable AI-powered translation tool.",
    siteName: "Translator Max",
    images: [
      {
        url: "https://translatormax.com/android-chrome-512x512.png",
        width: 512,
        height: 512,
        alt: "Translator Max Logo",
      },
    ],
  },

  // Twitter
  twitter: {
    card: "summary_large_image",
    title: "AI Translator - Fast & Accurate Language Translation | Translator Max",
    description: "Free AI translator with instant, accurate translations between 60+ languages. Auto-detect source language or choose manually. Fast, reliable AI-powered translation tool.",
    images: ["https://translatormax.com/android-chrome-512x512.png"],
    creator: "@translatormax",
  },

  // Icons and favicons
  icons: {
    icon: [
      { url: "https://translatormax.com/favicon.ico", type: "image/x-icon" },
      { url: "https://translatormax.com/favicon.svg", type: "image/svg+xml" },
      { url: "https://translatormax.com/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "https://translatormax.com/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [
      { url: "https://translatormax.com/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    other: [
      {
        rel: "mask-icon",
        url: "https://translatormax.com/favicon.svg",
        color: "#1E90FF",
      },
    ],
  },

  // Web App Manifest
  manifest: "/site.webmanifest",

  // Robots
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#1E90FF",
};

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // 从中间件注入的请求头中获取语言，用于SSR设置 <html lang="...">
  const h = await headers();
  const reqLocale = (h.get('x-locale') || 'en').toLowerCase();
  const htmlLang = reqLocale === 'zh-tw' ? 'zh-TW' : reqLocale;
  // Mediavine's wrapper injects ads across the whole document and has no
  // per-user off switch, so working Pro subscribers must not receive it at
  // all. The cookie is written client-side by SubscriptionContext whenever the
  // status check resolves; absent cookie means anonymous/free → ads enabled.
  const proVisitor =
    (await cookies()).get(AD_CONFIG.PRO_COOKIE_NAME)?.value === '1';
  const showMediavineScript =
    AD_CONFIG.PROVIDER === 'mediavine' && !proVisitor;
  return (
    <html lang={htmlLang}>
      <head>
        <Script
          id="umami-analytics"
          src="https://umami.translatormax.com/script.js"
          data-website-id="667e41cc-094b-4b3c-8dcb-456e32fcfc10"
          strategy="afterInteractive"
        />
        {GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_ID}', {
                  page_path: window.location.pathname,
                });
              `}
            </Script>
          </>
        )}
        {showMediavineScript && (
          <script
            async
            data-noptimize="1"
            data-cfasync="false"
            src={AD_CONFIG.MEDIAVINE_SCRIPT_SRC}
          />
        )}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="icon" type="image/x-icon" href="https://translatormax.com/favicon.ico" />
      </head>
      <body className={`${inter.variable} ${robotoMono.variable} antialiased flex flex-col min-h-screen font-sans bg-slate-50 text-slate-900`}>
        <FontLoader />
        <AuthProvider>
          <SubscriptionProvider>
            {AD_CONFIG.PROVIDER === "adsense" && <AdSenseScript />}
            <Navbar />
            <main className="flex-grow pb-[70px] lg:pb-0">
              {children}
            </main>
            <Footer />
            <PricingModal />
            <BackToTop />
          </SubscriptionProvider>
        </AuthProvider>
        <Script
          id="dmca-badge"
          src="https://images.dmca.com/Badges/DMCABadgeHelper.min.js"
          strategy="lazyOnload"
        />
      </body>
    </html>
  );
}
