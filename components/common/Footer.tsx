"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  ShieldCheck,
  Download,
  Share2,
  Check,
  ZoomIn,
  X,
} from "lucide-react";

const emptySubscribe = () => () => {};

// 🖼️ তোমার public/images ফোল্ডারে রাখা SutraNet-এর ছবির নাম এখানে দাও
const QR_IMAGE_PATH = "/images/qr-code.png";

export default function Footer() {
  const [sharedStatus, setSharedStatus] = useState<"idle" | "copied">("idle");
  const [isCardOpen, setIsCardOpen] = useState(false);

  const siteUrl = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => "https://sutranet.thegrowtech.in",
  );

  const handleShareWithCard = async () => {
    const shareTitle = "SutraNet — Digital Identity & CV Builder";
    const shareText = `🪪 *SutraNet*\nCreate clean, job-ready resumes, verified personal profiles & business hubs with a unique SutraNet ID and QR code.\n\n🔗 Visit Website: ${siteUrl}`;

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }

    try {
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.src = QR_IMAGE_PATH;

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || 720;
      canvas.height = img.naturalHeight || 1080;
      const ctx = canvas.getContext("2d");

      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      }

      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );

      if (blob) {
        const cardFile = new File([blob], "sutranet-digital-info-card.png", {
          type: "image/png",
        });

        if (
          typeof navigator !== "undefined" &&
          navigator.canShare &&
          navigator.canShare({ files: [cardFile] })
        ) {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            files: [cardFile],
          });
          return;
        }
      }

      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: siteUrl,
        });
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setSharedStatus("copied");
      setTimeout(() => setSharedStatus("idle"), 2000);
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = siteUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setSharedStatus("copied");
      setTimeout(() => setSharedStatus("idle"), 2000);
    }
  };

  return (
    <>
      <footer className="border-t border-neutral-200 bg-white text-neutral-800 print:hidden">
        <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 pt-12 pb-8 sm:pt-16 sm:pb-10">
          {/* ওপরের মেইন গ্রিড */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10 pb-10 sm:pb-12 border-b border-neutral-200/80">
            {/* ১. ব্র্যান্ড ও সংক্ষিপ্ত বিবরণ (৪ কলাম) */}
            <div className="sm:col-span-2 lg:col-span-4 space-y-4">
              <Link href="/" className="inline-flex items-center gap-2.5 group">
                <div className="relative h-7 w-7 sm:h-8 sm:w-8 overflow-hidden rounded-xs transition-transform duration-300 group-hover:scale-95 shrink-0">
                  <Image
                    src="/images/sutranet-logo.png"
                    alt="SutraNet Logo"
                    fill
                    priority
                    sizes="32px"
                    className="object-contain"
                  />
                </div>
                <span className="text-lg font-light tracking-tight text-neutral-950">
                  Sutra
                  <span className="font-serif italic font-normal">Net</span>
                </span>
              </Link>

              <p className="text-xs sm:text-sm text-neutral-600 font-light max-w-sm leading-relaxed">
                Create clean, job-ready resumes, verified personal profiles, and
                business hubs. Connect your paper CV with your live online
                profile using a unique SutraNet ID and QR code.
              </p>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-neutral-50 border border-neutral-200 rounded-xs text-[10.5px] font-mono text-neutral-700">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Privacy-First Digital Identity Network</span>
              </div>
            </div>

            {/* ২. প্ল্যাটফর্ম লিংকস (২ কলাম) */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-[11px] font-mono font-bold uppercase tracking-widest text-neutral-950">
                Platform
              </h3>
              <ul className="space-y-2.5 text-xs text-neutral-600">
                <li>
                  <Link
                    href="/"
                    className="hover:text-neutral-950 transition-colors"
                  >
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    href="/create-cv"
                    className="hover:text-neutral-950 transition-colors inline-flex items-center gap-1"
                  >
                    <span>Free CV Builder</span>
                    <ArrowUpRight className="h-3 w-3 opacity-60" />
                  </Link>
                </li>
                <li>
                  <Link
                    href="/find-talent"
                    className="hover:text-neutral-950 transition-colors"
                  >
                    Find Talent Directory
                  </Link>
                </li>
                <li>
                  <Link
                    href="/find-enterprise"
                    className="hover:text-neutral-950 transition-colors"
                  >
                    Find Enterprise Directory
                  </Link>
                </li>
              </ul>
            </div>

            {/* ৩. অ্যাকাউন্ট ও কুইক অ্যাকশন (২ কলাম) */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-[11px] font-mono font-bold uppercase tracking-widest text-neutral-950">
                Get Started
              </h3>
              <ul className="space-y-2.5 text-xs text-neutral-600">
                <li>
                  <Link
                    href="/auth"
                    className="hover:text-neutral-950 transition-colors"
                  >
                    Sign In / Create Account
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard"
                    className="hover:text-neutral-950 transition-colors"
                  >
                    Manage Your Profile &amp; Privacy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#how-it-works"
                    className="hover:text-neutral-950 transition-colors"
                  >
                    How SutraNet Works
                  </Link>
                </li>
              </ul>
            </div>

            {/* ৪. Digital Info Card (৪ কলাম — SutraNet-এর ক্লিন লাইট থিম অনুযায়ী) */}
            <div className="sm:col-span-2 lg:col-span-4 space-y-3">
              <h3 className="text-[11px] font-mono font-bold uppercase tracking-widest text-neutral-950">
                Share SutraNet
              </h3>

              <div className="flex items-center gap-3.5 rounded-xl border border-neutral-200 bg-neutral-50/80 p-3 w-full max-w-md">
                <button
                  type="button"
                  onClick={() => setIsCardOpen(true)}
                  title="Tap to enlarge Digital Info Card"
                  className="group relative h-32 w-22 sm:h-36 sm:w-24 shrink-0 overflow-hidden rounded-lg bg-neutral-100 shadow-xs border border-neutral-200 cursor-pointer"
                >
                  <Image
                    src={QR_IMAGE_PATH}
                    alt="SutraNet Digital Info Card"
                    fill
                    className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 640px) 88px, 96px"
                  />
                  <span className="absolute bottom-1 right-1 flex h-6 w-6 items-center justify-center rounded-md bg-neutral-950/80 text-white opacity-90 group-hover:opacity-100">
                    <ZoomIn className="h-3.5 w-3.5" />
                  </span>
                </button>

                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-neutral-900">
                      Digital Info Card
                    </p>
                    <p className="text-[11px] text-neutral-500 leading-snug mt-0.5">
                      Tap the card to view details &amp; scan QR code
                    </p>
                    <p className="truncate font-mono text-[10px] sm:text-[11px] text-neutral-700 mt-1">
                      {siteUrl.replace(/^https?:\/\//, "")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <a
                      href={QR_IMAGE_PATH}
                      download="sutranet-digital-info-card.png"
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-800 transition-all hover:bg-neutral-100 active:scale-95 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" />
                      <span>Save Card</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleShareWithCard}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-neutral-950 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-all hover:bg-neutral-800 active:scale-95 cursor-pointer"
                    >
                      {sharedStatus === "copied" ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Share</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* নিচের কপিরাইট, লিগ্যাল লিংকস ও ক্রেডিট বার */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-mono text-neutral-500">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
              <p>© 2026 SutraNet. All rights reserved.</p>
              <span className="text-neutral-300">•</span>
              <Link
                href="/privacy-policy"
                className="hover:text-neutral-950 transition-colors"
              >
                Privacy Policy
              </Link>
              <span className="text-neutral-300">•</span>
              <Link
                href="/terms"
                className="hover:text-neutral-950 transition-colors"
              >
                Terms &amp; Conditions
              </Link>
            </div>

            <p className="text-center sm:text-right">
              Built by{" "}
              <a
                href="https://digitalsolutions.thegrowtech.in"
                target="_blank"
                rel="noopener noreferrer"
                className="text-neutral-900 font-semibold hover:underline transition-colors"
              >
                Grow Tech Digital Solutions
              </a>{" "}
              - ❤️ Kolkata, India
            </p>
          </div>
        </div>
      </footer>

      {/* 🔍 ক্লিক করলে পুরো স্ক্রিনে Digital Info Card বড় হয়ে দেখানোর মডাল */}
      {isCardOpen && (
        <div
          onClick={() => setIsCardOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setIsCardOpen(false)}
              aria-label="Close Digital Info Card"
              className="absolute -top-3 -right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-neutral-950 text-white hover:bg-neutral-800 transition cursor-pointer shadow-lg"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative aspect-2/3 w-full overflow-hidden rounded-xl bg-neutral-100">
              <Image
                src={QR_IMAGE_PATH}
                alt="SutraNet Full Info Card"
                fill
                className="object-cover"
                sizes="(max-width: 640px) 90vw, 384px"
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <a
                href={QR_IMAGE_PATH}
                download="sutranet-digital-info-card.png"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs font-bold text-neutral-900 hover:bg-neutral-100 transition"
              >
                <Download className="h-4 w-4" />
                <span>Save Card</span>
              </a>
              <button
                type="button"
                onClick={handleShareWithCard}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-neutral-950 px-3 py-2 text-xs font-bold text-white hover:bg-neutral-800 transition cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                <span>Share on WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
