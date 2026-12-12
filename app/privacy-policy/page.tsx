import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, ArrowLeft, Mail, MapPin } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | SutraNet",
  description:
    "Learn how SutraNet protects your digital identity, CV data, OTP/PIN credentials, and profile visibility preferences.",
};

export default function PrivacyPolicyPage() {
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
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Privacy-First Digital Identity Network</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-light tracking-tight text-neutral-950">
            Privacy{" "}
            <span className="font-serif italic font-normal">Policy</span>
          </h1>
          <p className="mt-3 text-xs sm:text-sm font-mono text-neutral-500">
            Effective Date: December 2026 • SutraNet (Built by Grow Tech Digital
            Solutions)
          </p>
          <p className="mt-4 text-sm sm:text-base text-neutral-600 leading-relaxed max-w-5xl">
            At <strong className="text-neutral-950">SutraNet</strong>, we are
            committed to giving individuals and organizations full control over
            their professional identity, resumes, and public profile visibility
            in accordance with the Digital Personal Data Protection Act, 2023
            (India).
          </p>
        </div>

        {/* Policy Sections */}
        <div className="space-y-8 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-10 lg:p-12 text-sm sm:text-base leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-950">
              1. Information We Collect
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-neutral-600">
              <li>
                <strong className="text-neutral-950">
                  Authentication &amp; Security Data:
                </strong>{" "}
                Email address, Google OAuth basic profile, one-time passwords
                (OTP) for verification, and encrypted security PINs used to
                protect your account.
              </li>
              <li>
                <strong className="text-neutral-950">
                  Individual &amp; CV Builder Data:
                </strong>{" "}
                Name, profile photo, contact details, education, work
                experience, skills, and portfolio links entered into your
                SutraNet profile or Free CV Builder.
              </li>
              <li>
                <strong className="text-neutral-950">
                  Organization &amp; Enterprise Data:
                </strong>{" "}
                Company name, logo, industry category, contact information, and
                public business details listed on Enterprise Hubs.
              </li>
              <li>
                <strong className="text-neutral-950">
                  Usage &amp; Analytics Data:
                </strong>{" "}
                Basic device, browser, and page-view analytics to keep the
                network fast and reliable.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-6 border-t border-neutral-200">
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-950">
              2. Public Directories &amp; Profile Visibility Controls
            </h2>
            <p className="text-neutral-600">
              Your unique SutraNet ID, QR Smart Card, and public profile page
              are designed to help recruiters, clients, or partners verify your
              identity easily. You retain complete control over what appears in
              the <strong className="text-neutral-950">Find Talent</strong> and{" "}
              <strong className="text-neutral-950">Find Enterprise</strong>{" "}
              directories and can update or hide your profile details anytime
              from your{" "}
              <Link
                href="/dashboard"
                className="text-neutral-950 font-medium underline"
              >
                Dashboard
              </Link>
              .
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-neutral-200">
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-950">
              3. Data Storage &amp; Trusted Infrastructure
            </h2>
            <p className="text-neutral-600">
              We never sell, rent, or monetize your personal resume or identity
              information. Your data is stored securely using{" "}
              <strong className="text-neutral-950">Supabase</strong> (database
              and authentication) and hosted on{" "}
              <strong className="text-neutral-950">Vercel</strong> with
              encrypted HTTPS connections.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-neutral-200">
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-950">
              4. Contact &amp; Data Deletion Requests
            </h2>
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-5 space-y-2 text-xs sm:text-sm">
              <p className="font-bold text-neutral-950">
                SutraNet — A Product by Grow Tech Digital Solutions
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
