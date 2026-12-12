import type { Metadata } from "next";
import Link from "next/link";
import { FileText, ArrowLeft, Mail, MapPin } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms & Conditions | SutraNet",
  description:
    "Read the Terms & Conditions governing user profiles, CV generation, SutraNet IDs, and directory listings on SutraNet.",
};

export default function TermsAndConditionsPage() {
  return (
    <main className="min-h-screen bg-white text-neutral-800 pt-24 sm:pt-28 pb-20 px-4 sm:px-6 lg:px-8 font-sans selection:bg-neutral-900 selection:text-white">
      <div className="mx-auto max-w-7xl">
        {/* Back Link */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-neutral-600 hover:text-neutral-950 transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>

        {/* Header Card */}
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-6 sm:p-10 lg:p-12 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xs border border-neutral-200 bg-white text-neutral-800 text-xs font-mono uppercase tracking-wider mb-4">
            <FileText className="w-4 h-4 text-neutral-800" />
            <span>Platform Usage Terms</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-light tracking-tight text-neutral-950">
            Terms &amp;{" "}
            <span className="font-serif italic font-normal">Conditions</span>
          </h1>
          <p className="mt-3 text-xs sm:text-sm font-mono text-neutral-500">
            Last Updated: December 2026 • SutraNet
          </p>
          <p className="mt-4 text-sm sm:text-base text-neutral-600 leading-relaxed max-w-5xl">
            By accessing <strong className="text-neutral-950">SutraNet</strong>,
            generating a resume, or registering an Individual or Organization
            identity profile, you agree to abide by these Terms &amp;
            Conditions.
          </p>
        </div>

        {/* Terms Sections */}
        <div className="space-y-8 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-10 lg:p-12 text-sm sm:text-base leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-950">
              1. Authenticity of User &amp; Organization Profiles
            </h2>
            <p className="text-neutral-600">
              You agree to provide accurate, truthful, and up-to-date
              information on your SutraNet profile, resume, and organization
              page. Impersonating another person, creating fake business
              listings, or uploading misleading credentials is strictly
              prohibited and may result in immediate account suspension.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-neutral-200">
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-950">
              2. Account Security (OTP &amp; Security PIN)
            </h2>
            <p className="text-neutral-600">
              You are responsible for safeguarding your registered email, OTP
              codes, and SutraNet security PIN. Any edits or publications made
              using your authenticated session are your responsibility.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-neutral-200">
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-950">
              3. Nature of SutraNet ID &amp; Smart Cards
            </h2>
            <p className="text-neutral-600">
              SutraNet IDs and QR Smart Cards serve as a digital professional
              and business networking bridge. SutraNet is not a government
              identity issuer, and a SutraNet profile does not replace official
              statutory identification documents.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-neutral-200">
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-950">
              4. Community &amp; Directory Conduct
            </h2>
            <p className="text-neutral-600">
              Users participating in the SutraNet Community or contacting
              profiles through Talent and Enterprise directories must maintain
              professional conduct. Spamming, scraping user contact details, or
              harassment is strictly prohibited.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-neutral-200">
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-950">
              5. Governing Law &amp; Contact
            </h2>
            <p className="text-neutral-600">
              These terms are governed by the laws of India, with jurisdiction
              in Kolkata / North 24 Parganas, West Bengal.
            </p>
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-5 space-y-2 text-xs sm:text-sm">
              <p className="font-bold text-neutral-950">
                SutraNet — Grow Tech Digital Solutions
              </p>
              <p className="flex items-start gap-2 text-neutral-600">
                <MapPin className="w-4 h-4 text-neutral-800 shrink-0 mt-0.5" />
                <span>
                  Netaji Nagar, Katakhal, Madhyamgram, Kolkata - 700132, West
                  Bengal, India
                </span>
              </p>
              <p className="flex items-center gap-2 text-neutral-600">
                <Mail className="w-4 h-4 text-neutral-800 shrink-0" />
                <a
                  href="mailto:support@thegrowtech.in"
                  className="text-neutral-950 font-medium hover:underline"
                >
                  support@thegrowtech.in
                </a>
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
