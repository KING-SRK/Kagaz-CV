import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import Navbar from "@/components/common/Navbar";
import ConditionalFooter from "@/components/common/ConditionalFooter";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import CookieBanner from "@/components/CookieBanner";
import TrackingScripts from "@/components/TrackingScripts";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://sutranet.thegrowtech.in"),
  title: {
    default:
      "SutraNet — Verified Digital Identity, Smart Visiting Card & Free CV Builder",
    template: "%s | SutraNet by Grow Tech",
  },
  description:
    "Create your verified digital identity, interactive smart visiting card, company profile hub, and ATS-friendly job-ready CV in minutes with SutraNet by Grow Tech.",
  keywords: [
    "SutraNet",
    "SutraNet Grow Tech",
    "Digital Identity Card India",
    "Smart Visiting Card Online",
    "Free CV Builder India",
    "ATS Resume Maker Online",
    "Verified Talent Directory",
    "Business Profile Hub",
    "Kagaz ID",
    "thegrowtech.in",
  ],
  authors: [{ name: "Grow Tech", url: "https://thegrowtech.in" }],
  creator: "Grow Tech",
  publisher: "Grow Tech",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://sutranet.thegrowtech.in",
    siteName: "SutraNet by Grow Tech",
    title:
      "SutraNet — Connected Digital Identity, Smart Card & Free CV Builder",
    description:
      "Build verified personal & business digital identities, shareable smart cards, and professional resumes on SutraNet.",
    images: [
      {
        url: "/images/sutranet-logo.png",
        width: 1200,
        height: 630,
        alt: "SutraNet — Connected Digital Identity & CV Builder",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SutraNet — Verified Digital Identity & CV Builder",
    description:
      "Create verified digital identities, business hubs, and job-ready resumes with SutraNet by Grow Tech.",
    images: ["/images/sutranet-logo.png"],
  },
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
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://sutranet.thegrowtech.in/#website",
        url: "https://sutranet.thegrowtech.in",
        name: "SutraNet",
        description:
          "Connected Digital Identity, Smart Visiting Card, Business Hub & Free CV Builder by Grow Tech.",
        publisher: {
          "@id": "https://thegrowtech.in/#organization",
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate:
              "https://sutranet.thegrowtech.in/find-talent?q={search_term_string}",
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": "https://thegrowtech.in/#organization",
        name: "Grow Tech",
        url: "https://thegrowtech.in",
        logo: {
          "@type": "ImageObject",
          url: "https://sutranet.thegrowtech.in/images/sutranet-logo.png",
        },
        sameAs: [
          "https://thegrowtech.in",
          "https://digitalsolutions.thegrowtech.in",
          "https://computersolutions.thegrowtech.in",
        ],
      },
      {
        "@type": "SoftwareApplication",
        name: "SutraNet",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: "https://sutranet.thegrowtech.in",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "INR",
        },
        featureList: [
          "Verified Digital Identity & Kagaz ID",
          "Interactive Smart Visiting Cards",
          "ATS-Friendly Free CV Builder with 8 Templates",
          "Company Profile & Portfolio Hub",
          "Verified Talent & Enterprise Directory",
        ],
      },
    ],
  };

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* 🔍 Google Structured Data (WebSite + Organization Schema) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={<div className="h-20" />}>
          <Navbar />
        </Suspense>
        <main className="flex-1">{children}</main>
        <ConditionalFooter />

        {/* 🍪 Consent-based Google Analytics & Meta Pixel */}
        <TrackingScripts />

        {/* 🚀 Grow Tech Custom Analytics */}
        <Suspense fallback={null}>
          <AnalyticsTracker site="sutranet" />
        </Suspense>

        <CookieBanner />
      </body>
    </html>
  );
}
