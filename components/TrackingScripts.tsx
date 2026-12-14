// components/TrackingScripts.tsx
"use client";

import { useSyncExternalStore } from "react";
import Script from "next/script";

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

function subscribeConsent(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("sutranet-cookie-consent-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("sutranet-cookie-consent-change", callback);
  };
}

function getConsentSnapshot(): boolean {
  return localStorage.getItem("sutranet_cookie_consent") === "accepted";
}

function getServerConsentSnapshot(): boolean {
  return false;
}

export default function TrackingScripts() {
  const hasConsented = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );

  // ভিজিটর Accept All না চাপা পর্যন্ত GA4 লোড হবে না
  if (!hasConsented || !GA_MEASUREMENT_ID) {
    return null;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
      <Script id="sutranet-ga4" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_MEASUREMENT_ID}', {
            page_path: window.location.pathname,
          });
        `}
      </Script>
    </>
  );
}
