import type { Metadata, Viewport } from "next";
import { Inter, Roboto_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { AuthProvider } from "../contexts/AuthContext";
import { SubscriptionProvider } from "../contexts/SubscriptionContext";
import AdSenseScript from "@/components/ads/AdSenseScript";
import { ShareProvider } from "@/components/share/ShareProvider";
import ShareFab from "@/components/share/ShareFab";
import PricingModal from "../components/pricing/PricingModal";
import BackToTop from "../components/BackToTop";
import Script from "next/script";
import { SITE_NAME, SITE_TWITTER, SITE_URL } from "@/lib/siteConfig";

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
  metadataBase: new URL(SITE_URL),
  title: "AI Translator - 65+ Languages, Tone Control & Layout PDF | Translator Max",
  description: "Free AI translator with instant streaming across 65+ languages, 5 AI tones, context hints, voice & layout-preserving PDF/Markdown/TXT translation.",
  keywords: "AI translator, online translation, free translator, tone translator, PDF translator, language translation, custom translator",
  authors: [{ name: "Translator Max Team" }],
  creator: SITE_NAME,
  publisher: SITE_NAME,

  // Google Search Console verification
  verification: {
    google: "eJyditJ05HdG2T6hxBdg50MjlUkdY10v0VB7Xbmd5F4",
  },

  // Open Graph / Facebook
  openGraph: {
    type: "website",
    locale: "en_US",
    url: `${SITE_URL}/`,
    title: "AI Translator - 65+ Languages, Tone Control & Layout PDF | Translator Max",
    description: "Free AI translator with instant streaming across 65+ languages, 5 AI tones, context hints, voice & layout-preserving PDF/Markdown/TXT translation.",
    siteName: SITE_NAME,
    images: [
      {
        url: `${SITE_URL}/android-chrome-512x512.png`,
        width: 512,
        height: 512,
        alt: "Translator Max Logo",
      },
    ],
  },

  // Twitter
  twitter: {
    card: "summary_large_image",
    title: "AI Translator - 65+ Languages, Tone Control & Layout PDF | Translator Max",
    description: "Free AI translator with instant streaming across 65+ languages, 5 AI tones, context hints, voice & layout-preserving PDF/Markdown/TXT translation.",
    images: [`${SITE_URL}/android-chrome-512x512.png`],
    creator: SITE_TWITTER,
  },

  // Icons and favicons
  icons: {
    icon: [
      { url: `${SITE_URL}/favicon.ico`, type: "image/x-icon" },
      { url: `${SITE_URL}/favicon.svg`, type: "image/svg+xml" },
      { url: `${SITE_URL}/favicon-32x32.png`, sizes: "32x32", type: "image/png" },
      { url: `${SITE_URL}/favicon-16x16.png`, sizes: "16x16", type: "image/png" },
    ],
    apple: [
      { url: `${SITE_URL}/apple-touch-icon.png`, sizes: "180x180", type: "image/png" },
    ],
    other: [
      {
        rel: "mask-icon",
        url: `${SITE_URL}/favicon.svg`,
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="icon" type="image/x-icon" href={`${SITE_URL}/favicon.ico`} />
      </head>
      <body className={`${inter.variable} ${robotoMono.variable} antialiased flex flex-col min-h-screen font-sans bg-slate-50 text-slate-900`}>
        <AuthProvider>
          <SubscriptionProvider>
            <ShareProvider>
              <AdSenseScript />
              <Navbar />
              <main className="flex-grow">
                {children}
              </main>
              <Footer />
              <ShareFab />
              <PricingModal />
              <BackToTop />
            </ShareProvider>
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
