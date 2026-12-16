// app/dashboard/organization/page.tsx
"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Info,
  CreditCard,
} from "lucide-react";
import { toPng } from "html-to-image";
import CompanySmartCard, { CompanyCardData } from "./CompanySmartCard";
import { getCompanyProfile } from "@/lib/organizationService";
import { PVC_CARD_PRICE } from "@/lib/pvcCardOrder";
import CompanyDetailsSection from "./CompanyDetailsSection";
import CompanyPrivacyModal from "./components/CompanyPrivacyModal";
import { getActiveSession } from "@/app/auth/_utils/session";

function isSet(val?: string | null): boolean {
  if (!val) return false;
  const clean = val.trim().toLowerCase();
  return (
    clean !== "" &&
    clean !== "not set" &&
    clean !== "contact not set" &&
    clean !== "organization name" &&
    clean !== "business category" &&
    clean !== "kolkata, wb" &&
    clean !== "null" &&
    clean !== "undefined"
  );
}

function formatMissingList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

export default function OrganizationDashboardPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [kagazId, setKagazId] = useState("");
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [cardData, setCardData] = useState<CompanyCardData>({
    name: "Not Set",
    logoUrl: "",
    category: "Not Set",
    tagline: "",
    phone: "Not Set",
    website: "",
    address: "Not Set",
    estYear: "Not Set",
    isVerified: false,
  });

  const hasValidId = Boolean(kagazId.trim());
  const hasValidName = isSet(cardData.name);
  const hasValidPhone = isSet(cardData.phone);
  const hasValidAddress = isSet(cardData.address);
  const hasValidLogo = isSet(cardData.logoUrl);

  const missingFields = (() => {
    const list: string[] = [];
    if (!hasValidName) list.push("company name");
    if (!hasValidPhone) list.push("phone number");
    if (!hasValidAddress) list.push("address");
    if (!hasValidLogo) list.push("company logo");
    return list;
  })();

  const canDownloadCard = hasValidId && missingFields.length === 0;

  const missingReason = (() => {
    if (!hasValidId) {
      return "No SutraNet ID found.";
    }
    if (missingFields.length > 0) {
      return `Set your ${formatMissingList(missingFields)} in your profile to download the card.`;
    }
    return null;
  })();

  const showNotice = (message: string) => {
    setDownloadNotice(message);
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => {
      setDownloadNotice(null);
    }, 3500);
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    async function verifyAndLoadOrg() {
      // ✅ ২৪ ঘণ্টার অ্যাক্টিভ সেশন চেক
      const session = getActiveSession();

      if (!session) {
        router.replace("/auth");
        return;
      }

      if (session.role === "individual") {
        router.replace("/dashboard/individual");
        return;
      }

      const { data, error } = await getCompanyProfile(session.id);

      if (error || !data) {
        router.replace("/dashboard/individual");
        return;
      }

      setKagazId(data.kagaz_id || session.id);

      const primaryBranch = data.branches?.[0];
      const formattedAddress =
        primaryBranch?.city && primaryBranch?.state
          ? `${primaryBranch.city}, ${primaryBranch.state}`
          : primaryBranch?.city || primaryBranch?.state || "Not Set";

      setCardData({
        name: data.company_name?.trim() || "Not Set",
        logoUrl: data.logo_url || "",
        category:
          data.business_category?.trim() || data.industry?.trim() || "Not Set",
        tagline: data.short_description?.trim() || "",
        phone: data.contacts?.[0]?.phone?.trim() || "Not Set",
        website: data.website || "",
        address: formattedAddress,
        estYear: data.est_year?.trim() || "Not Set",
        isVerified: data.is_verified || false,
      });

      setCheckingAuth(false);
    }

    verifyAndLoadOrg();

    const handleOrgUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        const updated = customEvent.detail;
        const primaryBranch = updated.branches?.[0];
        const formattedAddress =
          primaryBranch?.city && primaryBranch?.state
            ? `${primaryBranch.city}, ${primaryBranch.state}`
            : primaryBranch?.city || primaryBranch?.state || undefined;

        setCardData((prev) => ({
          ...prev,
          name:
            updated.company_name !== undefined
              ? updated.company_name?.trim() || "Not Set"
              : prev.name,
          logoUrl: updated.logo_url ?? prev.logoUrl,
          category:
            updated.business_category || updated.industry
              ? (updated.business_category || updated.industry).trim()
              : prev.category,
          tagline:
            updated.short_description !== undefined
              ? updated.short_description?.trim() || ""
              : prev.tagline,
          website: updated.website ?? prev.website,
          estYear:
            updated.est_year !== undefined
              ? updated.est_year?.trim() || "Not Set"
              : prev.estYear,
          ...(updated.contacts?.[0]?.phone !== undefined && {
            phone: updated.contacts[0].phone?.trim() || "Not Set",
          }),
          ...(formattedAddress !== undefined && {
            address: formattedAddress || "Not Set",
          }),
        }));
      }
    };

    window.addEventListener("company-updated", handleOrgUpdate);
    return () => window.removeEventListener("company-updated", handleOrgUpdate);
  }, [router]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FDFCFB] flex flex-col items-center justify-center gap-2 text-neutral-500 font-mono text-xs">
        <Loader2 className="h-5 w-5 animate-spin text-neutral-900" />
        <span>Verifying workspace access...</span>
      </div>
    );
  }

  const handleCopyLink = () => {
    if (!kagazId.trim()) {
      showNotice("No SutraNet ID found to copy.");
      return;
    }
    navigator.clipboard.writeText(`${window.location.origin}/p/${kagazId}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadCard = async () => {
    if (!canDownloadCard) {
      showNotice(
        missingReason ||
          "Complete your required organization details to download the card.",
      );
      return;
    }

    const frontEl = document.getElementById("org-card-front");
    const backEl = document.getElementById("org-card-back");

    if (!frontEl || !backEl) return;

    try {
      setDownloading(true);
      setDownloadNotice(null);

      const frontDataUrl = await toPng(frontEl, {
        cacheBust: true,
        pixelRatio: 3,
        width: 440,
        height: 265,
        skipFonts: true,
        imagePlaceholder:
          "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
        style: {
          transform: "none",
          width: "440px",
          height: "265px",
        },
      });

      const frontLink = document.createElement("a");
      frontLink.download = `CompanyCard-${kagazId || "org"}-Front.png`;
      frontLink.href = frontDataUrl;
      frontLink.click();

      await new Promise((resolve) => setTimeout(resolve, 400));

      const backDataUrl = await toPng(backEl, {
        pixelRatio: 3,
        width: 440,
        height: 265,
        style: {
          transform: "none",
          width: "440px",
          height: "265px",
        },
      });

      const backLink = document.createElement("a");
      backLink.download = `CompanyCard-${kagazId || "org"}-Back.png`;
      backLink.href = backDataUrl;
      backLink.click();
    } catch (err) {
      console.error("Failed to download company card:", err);
      showNotice("Could not download card right now. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const displayName = isSet(cardData.name) ? cardData.name.trim() : "Not Set";
  const displayEstYear = isSet(cardData.estYear)
    ? cardData.estYear.trim()
    : "Not Set";

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-neutral-950">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* ১. উপরের আইডেন্টিটি ও কোম্পানির স্মার্ট কার্ড সেকশন */}
        <div className="border border-neutral-200/80 bg-white p-4 sm:p-8 shadow-xs rounded-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
            <div className="lg:col-span-6 space-y-3.5 sm:space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[10px] font-mono uppercase tracking-wider rounded-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Enterprise Digital Identity</span>
              </div>

              <div className="flex items-center gap-3.5 sm:gap-4">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xs border border-neutral-200 bg-neutral-50 flex items-center justify-center overflow-hidden shrink-0">
                  {cardData.logoUrl ? (
                    <img
                      src={cardData.logoUrl}
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Building2 className="h-7 w-7 sm:h-8 sm:w-8 text-neutral-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <h1
                    className={`text-xl sm:text-2xl font-serif font-bold truncate ${
                      displayName === "Not Set"
                        ? "text-neutral-400 italic font-normal"
                        : "text-neutral-950"
                    }`}
                  >
                    {displayName}
                  </h1>
                  <p className="text-[11px] sm:text-xs font-mono text-neutral-500 mt-0.5 truncate">
                    ID: {kagazId || "Not Set"} • Est. {displayEstYear}
                  </p>
                </div>
              </div>

              <p className="text-xs font-sans text-neutral-600 leading-relaxed">
                Manage your organization&apos;s verified identity, branches,
                products &amp; services, team members, and official credentials
                in one unified hub.
              </p>
            </div>

            <div className="lg:col-span-6 flex flex-col items-center w-full">
              <div ref={cardRef} className="p-1 w-full flex justify-center">
                <CompanySmartCard kagazId={kagazId} data={cardData} />
              </div>

              {/* 📱 রেসপন্সিভ অ্যাকশন বাটন বার */}
              <div className="w-full max-w-90 sm:max-w-110 grid grid-cols-2 gap-2 mt-4">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center justify-center gap-1.5 border border-neutral-300 bg-white py-2 px-3 text-[11px] font-mono uppercase text-neutral-800 hover:bg-neutral-50 cursor-pointer rounded-xs transition-colors"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-neutral-600 shrink-0" />
                  )}
                  <span className="truncate">
                    {copied ? "Copied" : "Copy Link"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadCard}
                  disabled={!canDownloadCard || downloading}
                  title={
                    missingReason || "Download Company Card (Front & Back)"
                  }
                  className={`flex items-center justify-center gap-1.5 border py-2 px-3 text-[11px] font-mono uppercase rounded-xs transition-colors ${
                    canDownloadCard && !downloading
                      ? "border-neutral-900 bg-neutral-900 text-white hover:bg-neutral-800 cursor-pointer"
                      : "border-neutral-300 bg-neutral-100 text-neutral-400 cursor-not-allowed"
                  }`}
                >
                  {downloading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                  ) : (
                    <Download className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {downloading ? "Saving..." : "Download"}
                  </span>
                </button>

                <Link
                  href="/dashboard/order-card"
                  className="flex items-center justify-center gap-1.5 border border-amber-500 bg-amber-50 hover:bg-amber-500 text-amber-950 hover:text-white py-2 px-3 text-[11px] font-mono font-bold uppercase rounded-xs transition-colors"
                >
                  <CreditCard className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    Order PVC (₹{PVC_CARD_PRICE})
                  </span>
                </Link>

                <Link
                  href={kagazId ? `/p/${kagazId}` : "#"}
                  aria-disabled={!kagazId}
                  onClick={(e) => {
                    if (!kagazId) {
                      e.preventDefault();
                      showNotice(
                        "No SutraNet ID available for the public page.",
                      );
                    }
                  }}
                  className={`flex items-center justify-center gap-1.5 border py-2 px-3 text-[11px] font-mono font-bold uppercase rounded-xs transition-colors ${
                    kagazId
                      ? "border-emerald-600 bg-emerald-50/70 hover:bg-emerald-600 text-emerald-900 hover:text-white"
                      : "border-neutral-200 bg-neutral-100 text-neutral-400 pointer-events-none"
                  }`}
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Public Page</span>
                </Link>
              </div>

              {/* 🔔 Status hint explaining why card download is locked */}
              {missingReason && (
                <div className="mt-2.5 w-full max-w-90 sm:max-w-110">
                  <p className="text-[11px] font-mono text-amber-900 bg-amber-50 border border-amber-200/90 px-3 py-2 rounded-xs flex items-center gap-2">
                    <Info className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span>{missingReason}</span>
                  </p>
                </div>
              )}

              {downloadNotice && (
                <p className="mt-2 text-[11px] font-mono text-neutral-800 bg-neutral-100 border border-neutral-300 px-3 py-1.5 rounded-xs text-center max-w-110">
                  {downloadNotice}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ২. নিচের কোম্পানি ডিটেইলস কন্টেইনার */}
        <CompanyDetailsSection />
      </div>
      <CompanyPrivacyModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
        companyId={kagazId}
      />
    </div>
  );
}
