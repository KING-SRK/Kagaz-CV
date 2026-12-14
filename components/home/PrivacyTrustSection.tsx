// components/PrivacyTrustSection.tsx
"use client";

import Link from "next/link";
import {
  ShieldCheck,
  EyeOff,
  Lock,
  FileCheck2,
  ArrowRight,
  Sparkles,
} from "lucide-react";

interface PrivacyTrustSectionProps {
  variant?: "home" | "dashboard";
  className?: string;
}

const TRUST_PILLARS = [
  {
    icon: EyeOff,
    badge: "User Controlled",
    title: "Granular Visibility Controls",
    description:
      "You decide what appears publicly. Toggle phone, email, address, experience, or offerings on or off anytime from your privacy settings.",
  },
  {
    icon: Lock,
    badge: "2-Step Protection",
    title: "Google Sign-In + 4-Digit PIN",
    description:
      "Your workspace is protected with a hashed 4-digit security PIN alongside device trust and email verification checks.",
  },
  {
    icon: FileCheck2,
    badge: "Optional Vault",
    title: "No Forced Sensitive Uploads",
    description:
      "Create your digital profile and Smart Card without exposing private documents. Vault items stay separate and never auto-publish.",
  },
  {
    icon: ShieldCheck,
    badge: "Transparent Policy",
    title: "Built for Authentic Identity",
    description:
      "Clear privacy and terms standards so professionals and organizations can share verified details with confidence.",
  },
];

export default function PrivacyTrustSection({
  variant = "home",
  className = "",
}: PrivacyTrustSectionProps) {
  const isDashboard = variant === "dashboard";

  return (
    <section
      aria-labelledby="sutranet-privacy-trust-heading"
      className={`${
        isDashboard
          ? "border border-neutral-200 bg-white p-5 sm:p-7 rounded-xs"
          : "border-y border-neutral-200/80 bg-[#FDFCFB] py-12 sm:py-16"
      } ${className}`}
    >
      <div
        className={
          isDashboard
            ? "space-y-6"
            : "max-w-7xl mx-auto px-4 space-y-8"
        }
      >
        {/* হেডার অংশ */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200/80 pb-5">
          <div className="max-w-2xl space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-xs">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>Data Privacy &amp; Security</span>
            </div>

            <h2
              id="sutranet-privacy-trust-heading"
              className={
                isDashboard
                  ? "text-lg sm:text-xl font-serif font-bold text-neutral-950"
                  : "text-2xl sm:text-3xl font-serif font-bold tracking-tight text-neutral-950"
              }
            >
              Your Identity, Your Rules. Protected by Design.
            </h2>

            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              SutraNet is built so you stay in charge of your digital
              footprint—keeping public profiles clean while safeguarding account
              access.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/privacy-policy"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono uppercase tracking-wider border border-neutral-300 bg-white text-neutral-800 hover:border-neutral-950 hover:text-neutral-950 transition-colors rounded-xs"
            >
              <span>Privacy Policy</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* ৪টি মূল ট্রাস্ট পিলার */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {TRUST_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="border border-neutral-200 bg-white p-4 sm:p-5 rounded-xs flex flex-col justify-between space-y-3 hover:border-neutral-400 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-9 w-9 border border-neutral-200 bg-neutral-50 flex items-center justify-center rounded-xs shrink-0">
                      <Icon className="h-4 w-4 text-neutral-900" />
                    </div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 bg-emerald-50/90 border border-emerald-200/70 px-2 py-0.5 rounded-xs">
                      {item.badge}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-neutral-950 leading-snug">
                    {item.title}
                  </h3>

                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* নিচের সংক্ষিপ্ত আশ্বাস বার */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-neutral-950 text-white px-4 py-3.5 rounded-xs text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <p className="text-neutral-200 leading-relaxed">
              <strong className="font-medium text-white">
                Privacy Promise:
              </strong>{" "}
              You can update visibility preferences anytime and review our{" "}
              <Link
                href="/terms"
                className="underline underline-offset-2 text-emerald-300 hover:text-emerald-200"
              >
                Terms of Service
              </Link>{" "}
              for full transparency.
            </p>
          </div>

          <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 shrink-0">
            SutraNet Trust Standard
          </span>
        </div>
      </div>
    </section>
  );
}
