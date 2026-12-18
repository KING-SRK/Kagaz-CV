// app/dashboard/pvc-card/[kagazId]/page.tsx
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Loader2,
  Printer,
  RotateCw,
  ShieldCheck,
} from "lucide-react";
import { toPng } from "html-to-image";
import { supabase } from "@/lib/supabaseClient";
import SmartCard, {
  CardDesignType,
} from "@/app/dashboard/individual/SmartCard";
import CompanySmartCard, {
  CompanyCardData,
} from "@/app/dashboard/organization/CompanySmartCard";

const CARD_WIDTH = 440;
const CARD_HEIGHT = 265;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

function mapThemeToDesign(theme?: string | null): CardDesignType {
  const clean = (theme || "").trim().toLowerCase();
  if (clean === "obsidian") return "obsidian";
  if (clean === "titanium" || clean === "titanium_gradient") return "titanium";
  return "duo-split";
}

function extractFirstFromJsonArray(
  val: unknown,
): Record<string, unknown> | null {
  if (
    Array.isArray(val) &&
    val.length > 0 &&
    typeof val[0] === "object" &&
    val[0] !== null
  ) {
    return val[0] as Record<string, unknown>;
  }
  return null;
}

function PvcCardPrintPreviewContent() {
  const params = useParams<{ kagazId: string }>();
  const searchParams = useSearchParams();

  const rawId = decodeURIComponent(params?.kagazId || "").trim();
  const typeParam = searchParams.get("type");

  const [loading, setLoading] = useState(true);
  const [notFoundMsg, setNotFoundMsg] = useState<string | null>(null);
  const [role, setRole] = useState<"individual" | "organization">(
    typeParam === "organization" ? "organization" : "individual",
  );
  const [design, setDesign] = useState<CardDesignType>("duo-split");
  const [resolvedId, setResolvedId] = useState(rawId);
  const [downloadingSide, setDownloadingSide] = useState<
    "front" | "back" | "both" | null
  >(null);

  const [individualData, setIndividualData] = useState({
    name: "Not Set",
    phone: "Not Set",
    avatarUrl: "",
    title: "Not Set",
    dob: "Not Set",
    gender: "Not Set",
    tagline: "",
    address: "Not Set",
    email: "Not Set",
  });

  const [companyData, setCompanyData] = useState<CompanyCardData>({
    name: "Not Set",
    logoUrl: "",
    category: "Not Set",
    tagline: "",
    phone: "Not Set",
    website: "",
    address: "Not Set",
    estYear: "",
    isVerified: false,
  });

  useEffect(() => {
    let active = true;

    async function loadCardDetails() {
      if (!rawId) {
        setNotFoundMsg("Invalid Card ID.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setNotFoundMsg(null);

      try {
        // ১. Organization খুঁজি (type=organization হলে বা profiles-এ না পেলে)
        const tryLoadOrganization = async (): Promise<boolean> => {
          let orgQuery = supabase
            .from("company_profiles")
            .select(
              "id, profile_id, kagaz_id, company_name, logo_url, phone, email, industry, business_type, est_year, website, branches, contacts, is_verified",
            );

          orgQuery = isUuid(rawId)
            ? orgQuery.eq("id", rawId)
            : orgQuery.eq("kagaz_id", rawId);

          const { data: orgRow } = await orgQuery.maybeSingle();
          if (!active || !orgRow) return false;

          setRole("organization");
          setResolvedId(String(orgRow.kagaz_id || rawId));

          const firstContact = extractFirstFromJsonArray(orgRow.contacts);
          const firstBranch = extractFirstFromJsonArray(orgRow.branches);

          const branchCity =
            typeof firstBranch?.city === "string"
              ? firstBranch.city.trim()
              : "";
          const branchState =
            typeof firstBranch?.state === "string"
              ? firstBranch.state.trim()
              : "";
          const branchAddr =
            typeof firstBranch?.address_line === "string"
              ? firstBranch.address_line.trim()
              : "";

          const addr =
            branchCity && branchState
              ? `${branchCity}, ${branchState}`
              : branchAddr || branchCity || branchState || "Not Set";

          const contactPhone =
            typeof firstContact?.phone === "string"
              ? firstContact.phone.trim()
              : "";

          setCompanyData({
            name: String(orgRow.company_name || "").trim() || "Not Set",
            logoUrl: String(orgRow.logo_url || "").trim(),
            category:
              String(orgRow.industry || orgRow.business_type || "").trim() ||
              "Not Set",
            tagline: "",
            phone:
              String(orgRow.phone || "").trim() || contactPhone || "Not Set",
            website: String(orgRow.website || "").trim(),
            address: addr,
            estYear: String(orgRow.est_year || "").trim(),
            isVerified: Boolean(orgRow.is_verified),
          });
          return true;
        };

        if (typeParam === "organization") {
          const foundOrg = await tryLoadOrganization();
          if (foundOrg) {
            setLoading(false);
            return;
          }
        }

        // ২. Individual / profiles টেবিল থেকে খুঁজি
        let profileQuery = supabase
          .from("profiles")
          .select(
            "id, kagaz_id, role, full_name, title, email, phone, avatar_url, dob, gender, address_line, city, state, card_theme",
          );

        profileQuery = isUuid(rawId)
          ? profileQuery.eq("id", rawId)
          : profileQuery.eq("kagaz_id", rawId);

        const { data: prof } = await profileQuery.maybeSingle();
        if (!active) return;

        if (prof) {
          setRole("individual");
          setDesign(mapThemeToDesign(prof.card_theme));
          setResolvedId(String(prof.kagaz_id || rawId));

          const city = String(prof.city || "").trim();
          const state = String(prof.state || "").trim();
          const addrLine = String(prof.address_line || "").trim();
          const formattedAddr =
            city && state
              ? `${city}, ${state}`
              : addrLine || city || state || "Not Set";

          setIndividualData({
            name: String(prof.full_name || "").trim() || "Not Set",
            phone: String(prof.phone || "").trim() || "Not Set",
            avatarUrl: String(prof.avatar_url || "").trim(),
            title: String(prof.title || "").trim() || "Not Set",
            dob: String(prof.dob || "").trim() || "Not Set",
            gender: String(prof.gender || "").trim()
              ? String(prof.gender).trim().toUpperCase()
              : "Not Set",
            tagline: "",
            address: formattedAddr,
            email: String(prof.email || "").trim() || "Not Set",
          });
          setLoading(false);
          return;
        }

        // ৩. profiles-এ না পেলে company_profiles-এও একবার চেক করি
        if (typeParam !== "organization") {
          const foundOrgFallback = await tryLoadOrganization();
          if (!active) return;
          if (foundOrgFallback) {
            setLoading(false);
            return;
          }
        }

        setNotFoundMsg(`No card profile found for ID "${rawId}".`);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCardDetails();
    return () => {
      active = false;
    };
  }, [rawId, typeParam]);

  const exportSidePng = async (side: "front" | "back") => {
    const targetId =
      role === "organization"
        ? side === "front"
          ? "org-card-front"
          : "org-card-back"
        : side === "front"
          ? "card-front-side"
          : "card-back-side";

    const el = document.getElementById(targetId);
    if (!el) return;

    const dataUrl = await toPng(el, {
      cacheBust: true,
      pixelRatio: 3,
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      style: {
        transform: "none",
        width: `${CARD_WIDTH}px`,
        height: `${CARD_HEIGHT}px`,
      },
    });

    const link = document.createElement("a");
    const suffix = side === "front" ? "Front" : "Back";
    link.download = `${resolvedId || "card"}-${suffix}.png`;
    link.href = dataUrl;
    link.click();
  };

  const handleDownload = async (mode: "front" | "back" | "both") => {
    try {
      setDownloadingSide(mode);
      if (mode === "front" || mode === "both") {
        await exportSidePng("front");
      }
      if (mode === "both") {
        await new Promise((r) => setTimeout(r, 350));
      }
      if (mode === "back" || mode === "both") {
        await exportSidePng("back");
      }
    } catch (err) {
      console.error("Failed to export card PNG:", err);
    } finally {
      setDownloadingSide(null);
    }
  };

  const displayName =
    role === "organization" ? companyData.name : individualData.name;
  const displayPhone =
    role === "organization" ? companyData.phone : individualData.phone;

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-neutral-950 py-5 sm:py-8 px-3 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 print:hidden">
          <Link
            href="/dashboard/pvc-orders"
            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-neutral-700 hover:text-neutral-950 border border-neutral-200 bg-white px-3 py-2 rounded-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Orders</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-xs">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              {role === "organization" ? "ORG PVC" : "IND PVC"} •{" "}
              {resolvedId || "Card"}
            </span>
          </span>
        </div>

        <div className="bg-white border border-neutral-200/90 rounded-xs p-4 sm:p-6 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-neutral-100 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-semibold block">
                Smart Card Print Sheet
              </span>
              <h1 className="text-xl sm:text-2xl font-serif font-bold text-neutral-950">
                {displayName} ({resolvedId})
              </h1>
              <p className="text-xs font-mono text-neutral-500 mt-0.5">
                Type: <span className="uppercase">{role}</span> • Phone:{" "}
                <span>{displayPhone}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] print:hidden">
              <button
                type="button"
                disabled={loading || downloadingSide !== null}
                onClick={() => handleDownload("both")}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xs cursor-pointer disabled:opacity-50"
              >
                {downloadingSide === "both" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>Download Both PNG</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xs cursor-pointer disabled:opacity-50"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-neutral-500 font-mono text-xs">
              <Loader2 className="h-5 w-5 animate-spin text-neutral-900" />
              <span>Loading smart card design...</span>
            </div>
          ) : notFoundMsg ? (
            <div className="py-12 text-center text-xs font-mono text-red-700 bg-red-50 border border-red-200 rounded-xs">
              {notFoundMsg}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-neutral-600">
                  <span className="uppercase font-bold">Front Side</span>
                  <button
                    type="button"
                    disabled={downloadingSide !== null}
                    onClick={() => handleDownload("front")}
                    className="text-[11px] text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer print:hidden"
                  >
                    <Download className="h-3 w-3" />
                    <span>Front PNG</span>
                  </button>
                </div>
                <div className="overflow-x-auto pb-2 flex justify-center">
                  <div
                    style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
                    className="shrink-0"
                  >
                    {role === "organization" ? (
                      <CompanySmartCard
                        kagazId={resolvedId}
                        data={companyData}
                      />
                    ) : (
                      <SmartCard
                        role="individual"
                        kagazId={resolvedId}
                        design={design}
                        data={individualData}
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-neutral-600">
                  <span className="uppercase font-bold flex items-center gap-1">
                    <RotateCw className="h-3 w-3" />
                    <span>Back Side</span>
                  </span>
                  <button
                    type="button"
                    disabled={downloadingSide !== null}
                    onClick={() => handleDownload("back")}
                    className="text-[11px] text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer print:hidden"
                  >
                    <Download className="h-3 w-3" />
                    <span>Back PNG</span>
                  </button>
                </div>
                <div className="overflow-x-auto pb-2 flex justify-center">
                  <div
                    style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
                    className="shrink-0"
                  >
                    {role === "organization" ? (
                      <div
                        className="w-full h-full rounded-2xl p-5 flex flex-col justify-between text-white shadow-xl border border-neutral-800"
                        style={{
                          backgroundImage: "url('/cards/org-back-bg.jpg')",
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }}
                      >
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
                        <div className="flex justify-end items-center text-[9px] sm:text-[9.5px] font-mono text-neutral-300 z-10 font-medium text-right">
                          <p>
                            Official enterprise identity &amp; digital <br />{" "}
                            registry network.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="w-full h-full rounded-2xl p-5 flex flex-col justify-between text-white shadow-xl border border-neutral-800"
                        style={{
                          backgroundImage: "url('/cards/ind-back-bg.jpg')",
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }}
                      >
                        <div className="flex items-center justify-end gap-2.5 z-10">
                          <img
                            src="/images/sutranet-logo.png"
                            alt="SutraNet Logo"
                            className="w-6 h-6 rounded-sm"
                          />
                          <span className="text-sm font-semibold tracking-wide text-white font-mono">
                            Sutra
                            <span className="font-serif italic font-light text-neutral-200">
                              Net
                            </span>
                          </span>
                        </div>
                        <div className="flex justify-end items-center text-[9px] sm:text-[9.5px] font-mono text-neutral-200 z-10 font-medium text-right">
                          <p>
                            Official digital identity &amp; tech <br />{" "}
                            solutions portal.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PvcCardPrintPreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FDFCFB] flex flex-col items-center justify-center gap-2 text-neutral-500 font-mono text-xs">
          <Loader2 className="h-5 w-5 animate-spin text-neutral-900" />
          <span>Loading card preview...</span>
        </div>
      }
    >
      <PvcCardPrintPreviewContent />
    </Suspense>
  );
}
