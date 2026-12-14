// components/CookieBanner.tsx
"use client";

import { useState, useSyncExternalStore } from "react";
import { Cookie, ShieldCheck, X } from "lucide-react";

function subscribeConsent(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("sutranet-cookie-consent-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("sutranet-cookie-consent-change", callback);
  };
}

function getConsentSnapshot(): string | null {
  return localStorage.getItem("sutranet_cookie_consent");
}

function getServerConsentSnapshot(): string | null {
  return "pending";
}

export default function CookieBanner() {
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );
  const [dismissed, setDismissed] = useState(false);

  if (consent !== null || dismissed) {
    return null;
  }

  const handleChoice = (choice: "accepted" | "rejected") => {
    localStorage.setItem("sutranet_cookie_consent", choice);
    window.dispatchEvent(new Event("sutranet-cookie-consent-change"));
    setDismissed(true);
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:bottom-6 z-50 sm:max-w-md bg-white/95 backdrop-blur-md text-neutral-900 border border-neutral-300 p-4 sm:p-5 rounded-xs shadow-[0_12px_40px_rgba(0,0,0,0.12)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-neutral-950 text-[11px] font-mono uppercase tracking-wider font-semibold">
          <Cookie className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>Cookie &amp; Privacy Notice</span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Close cookie notice"
          className="text-neutral-400 hover:text-neutral-900 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="text-xs text-neutral-600 leading-relaxed mt-2">
        We use essential cookies and analytics tools to improve your experience
        and measure site performance. You can choose to accept or decline
        optional tracking cookies.
      </p>

      <div className="flex items-center gap-2.5 mt-4">
        <button
          type="button"
          onClick={() => handleChoice("accepted")}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 bg-neutral-950 hover:bg-neutral-800 text-white font-mono uppercase tracking-wider text-[11px] rounded-xs transition-colors cursor-pointer"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>Accept All</span>
        </button>
        <button
          type="button"
          onClick={() => handleChoice("rejected")}
          className="flex-1 py-2.5 px-3.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border border-neutral-300 font-mono uppercase tracking-wider text-[11px] rounded-xs transition-colors cursor-pointer"
        >
          Decline
        </button>
      </div>
    </div>
  );
}
