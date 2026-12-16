// app/dashboard/organization/CompanySmartCard.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { Building2, MapPin, Phone, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

export interface CompanyCardData {
  name: string;
  logoUrl: string;
  category: string;
  tagline: string;
  description?: string;
  phone: string;
  website: string;
  address: string;
  estYear: string;
  workingHours?: string;
  isVerified?: boolean;
}

interface CompanySmartCardProps {
  kagazId: string;
  data: CompanyCardData;
}

function formatOrgField(val?: string | null): {
  text: string;
  isEmpty: boolean;
} {
  const clean = (val || "").trim();
  if (
    !clean ||
    clean.toLowerCase() === "not set" ||
    clean.toLowerCase() === "contact not set" ||
    clean.toLowerCase() === "organization name" ||
    clean.toLowerCase() === "commercial enterprise" ||
    clean.toLowerCase() === "org-2611-0000" ||
    clean.toLowerCase() === "null" ||
    clean.toLowerCase() === "undefined"
  ) {
    return { text: "Not Set", isEmpty: true };
  }
  return { text: clean, isEmpty: false };
}

export default function CompanySmartCard({
  kagazId,
  data,
}: CompanySmartCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [scale, setScale] = useState(1);
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const CARD_WIDTH = 440;
  const CARD_HEIGHT = 265;

  const idField = formatOrgField(kagazId);
  const nameField = formatOrgField(data.name);
  const categoryField = formatOrgField(data.category);
  const taglineField = formatOrgField(data.tagline);
  const phoneField = formatOrgField(data.phone);
  const addressField = formatOrgField(data.address);

  const cleanLogoUrl = (data.logoUrl || "").trim();
  const hasValidLogo =
    Boolean(cleanLogoUrl) &&
    !["not set", "null", "undefined"].includes(cleanLogoUrl.toLowerCase()) &&
    failedLogoUrl !== cleanLogoUrl;

  useEffect(() => {
    const updateScale = () => {
      if (wrapperRef.current) {
        const availableWidth = wrapperRef.current.offsetWidth;
        if (availableWidth > 0 && availableWidth < CARD_WIDTH) {
          setScale(availableWidth / CARD_WIDTH);
        } else {
          setScale(1);
        }
      }
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  const publicUrl =
    typeof window !== "undefined" && !idField.isEmpty
      ? `${window.location.origin}/p/${idField.text}`
      : `https://sutranet.in/p/${!idField.isEmpty ? idField.text : "ORG"}`;

  const frontContent = (
    <div
      className="w-full h-full rounded-2xl shadow-xl border border-neutral-800 flex overflow-hidden text-white"
      style={{
        backgroundImage: "url('/cards/org-front-bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* বাঁদিকের মূল অংশ: কোম্পানির নাম, লোগো, আইডি, যোগাযোগ ও নিচে QR */}
      <div className="w-[85%] h-full p-5 flex flex-col justify-between gap-2 relative z-10">
        {/* ওপরের অংশ: SutraNet লোগো ও ভেরিফাইড ব্যাজ */}
        <div className="w-full flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <img
              src="/images/sutranet-logo.png"
              alt="SutraNet Logo"
              className="w-6 h-6"
            />
            <span className="text-xs font-semibold tracking-wide text-white font-mono">
              Sutra
              <span className="font-serif italic font-light text-neutral-300">
                Net
              </span>
            </span>
          </div>

          <div className="flex items-center gap-1 bg-emerald-950/90 border border-emerald-500/40 px-2 py-0.5 rounded-full text-[8px] font-mono tracking-wider text-emerald-300 shadow-xs shrink-0">
            <ShieldCheck className="h-2.5 w-2.5 text-emerald-400 shrink-0" />
            <span>VERIFIED</span>
          </div>
        </div>

        {/* মাঝখানের অংশ: কোম্পানির অফিশিয়াল আইডি */}
        <div className="flex items-center justify-center gap-2 py-1 px-2.5 rounded-md w-full">
          <span
            className={`text-lg font-mono font-bold tracking-wider ${
              idField.isEmpty
                ? "text-neutral-400 italic font-normal"
                : "text-white"
            }`}
          >
            {idField.text}
          </span>
        </div>

        {/* কোম্পানির লোগো, নাম ও ক্যাটাগরি */}
        <div className="flex items-center gap-3.5 my-0.5">
          <div className="h-14 w-14 rounded-xl border border-neutral-600 bg-neutral-900 shadow-md overflow-hidden flex items-center justify-center shrink-0">
            {hasValidLogo ? (
              <img
                key={cleanLogoUrl}
                src={cleanLogoUrl}
                alt={nameField.text}
                onError={() => setFailedLogoUrl(cleanLogoUrl)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Building2 className="h-7 w-7 text-neutral-300" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-0.5">
            <h2
              className={`text-sm sm:text-base font-serif font-bold truncate tracking-wide leading-tight ${
                nameField.isEmpty
                  ? "text-neutral-400 italic font-normal"
                  : "text-white"
              }`}
            >
              {nameField.text}
            </h2>
            <p
              className={`text-[9.5px] font-mono font-semibold tracking-wider uppercase truncate ${
                categoryField.isEmpty
                  ? "text-neutral-400 italic font-normal"
                  : "text-emerald-400"
              }`}
            >
              {categoryField.text}
            </p>
            {!taglineField.isEmpty && (
              <p className="text-[9px] font-sans text-neutral-300 truncate">
                {taglineField.text}
              </p>
            )}
          </div>
        </div>

        {/* নিচের অংশ: বাঁদিকে ফোন ও ঠিকানা, আর ডানদিকে QR কোড */}
        <div className="flex items-end justify-between gap-2 border-t border-white/15 pt-2 w-[90%]">
          <div className="space-y-1.5 text-[10px] font-mono text-neutral-200 min-w-0 flex-1">
            <div className="flex items-center gap-1.5 truncate">
              <Phone className="h-3 w-3 text-neutral-400 shrink-0" />
              <span
                className={`truncate font-medium ${
                  phoneField.isEmpty ? "text-neutral-400 italic" : ""
                }`}
              >
                {phoneField.text}
              </span>
            </div>

            <div className="flex items-center gap-1.5 truncate">
              <MapPin className="h-3 w-3 text-neutral-400 shrink-0" />
              <span
                className={`truncate font-medium ${
                  addressField.isEmpty ? "text-neutral-400 italic" : ""
                }`}
              >
                {addressField.text}
              </span>
            </div>
          </div>

          {/* QR কোড */}
          <div className="p-1 bg-white rounded-md shadow-md border border-neutral-600 shrink-0">
            <QRCodeSVG value={publicUrl} size={42} level="M" />
          </div>
        </div>
      </div>
    </div>
  );

  const backContent = (
    <div
      className="w-full h-full rounded-2xl p-5 flex flex-col justify-between text-white shadow-xl border border-neutral-800"
      style={{
        backgroundImage: "url('/cards/org-back-bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* ওপরের অংশ: SutraNet লোগো ও নাম */}
      <div className="flex items-center justify-end gap-2.5 z-10">
        <img
          src="/images/sutranet-logo.png"
          alt="SutraNet Logo"
          className="w-6 h-6"
        />
        <span className="text-sm font-semibold tracking-wide text-white font-mono">
          Sutra
          <span className="font-serif italic font-light text-neutral-300">
            Net
          </span>
        </span>
      </div>

      {/* মাঝখানের অংশ: QR কোড */}
      <div className="flex items-center justify-end my-auto relative z-10">
        <div className="p-2 bg-white rounded-xl shadow-lg border border-neutral-600 shrink-0">
          <QRCodeSVG
            value="https://sutra-net.vercel.app/"
            size={72}
            level="M"
          />
        </div>
      </div>

      {/* নিচের ফুটার: কর্পোরেট বিবরণ */}
      <div className="flex justify-end items-center text-[9px] sm:text-[9.5px] font-mono text-neutral-300 z-10 font-medium text-right">
        <p>
          Official enterprise identity &amp; digital <br /> registry network.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <div
        ref={wrapperRef}
        style={{ height: `${CARD_HEIGHT * scale}px` }}
        className="w-full max-w-110 flex items-center justify-center mx-auto relative"
      >
        <div
          onClick={() => setIsFlipped((prev) => !prev)}
          title="Click card to flip"
          style={{
            width: `${CARD_WIDTH}px`,
            height: `${CARD_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: "center center",
            perspective: "1000px",
          }}
          className="shrink-0 cursor-pointer select-none"
        >
          <div
            className="relative w-full h-full transition-transform duration-700 ease-in-out"
            style={{
              transformStyle: "preserve-3d",
              transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
            }}
          >
            {/* FRONT SIDE */}
            <div
              className="absolute inset-0 w-full h-full rounded-2xl"
              style={{
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
              }}
            >
              {frontContent}
            </div>

            {/* BACK SIDE */}
            <div
              className="absolute inset-0 w-full h-full rounded-2xl"
              style={{
                transform: "rotateY(180deg)",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
              }}
            >
              {backContent}
            </div>
          </div>
        </div>
      </div>

      {/* এক্সপোর্ট-রেডি ফ্ল্যাট কপি */}
      <div
        aria-hidden="true"
        className="fixed left-[-9999px] top-0 pointer-events-none"
      >
        <div
          id="org-card-front"
          style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
        >
          {frontContent}
        </div>
        <div
          id="org-card-back"
          style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
        >
          {backContent}
        </div>
      </div>
    </>
  );
}
