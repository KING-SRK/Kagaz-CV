"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Loader2,
  ShieldAlert,
  ArrowLeft,
  SlidersHorizontal,
  Lock,
  KeyRound,
  ArrowRight,
  Phone,
  BadgeCheck,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import PublicIndividualView, {
  PublicProfileData,
} from "./PublicIndividualView";
import PublicCompanyView, {
  PublicCompanyData,
  PublicJobItem,
} from "./PublicCompanyView";
import IndividualPrivacyModal from "@/app/dashboard/individual/components/IndividualPrivacyModal";
import CompanyPrivacyModal from "@/app/dashboard/organization/components/CompanyPrivacyModal";

type PublicIdentityClientProps = {
  kagazId?: string;
  isCardLocked?: boolean;
};

function getSessionUnlocked(kagazId: string): boolean {
  if (!kagazId || typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(`sutranet_card_unlocked_${kagazId}`) === "1";
  } catch {
    return false;
  }
}

function maskSutraNetId(id: string): string {
  const clean = id.trim();
  if (!clean) return "••••••";
  if (clean.length <= 4) return "••••";
  return `${clean.slice(0, 3)}•••${clean.slice(-2)}`;
}

function PublicIdentityContent({
  kagazId: propKagazId,
  isCardLocked: propIsCardLocked = false,
}: PublicIdentityClientProps) {
  const params = useParams();
  const paramKagazId =
    typeof params?.kagazId === "string"
      ? decodeURIComponent(params.kagazId)
      : "";
  const kagazId = propKagazId || paramKagazId;

  const [loading, setLoading] = useState(true);
  const [entityType, setEntityType] = useState<
    "individual" | "organization" | null
  >(null);
  const [individualData, setIndividualData] =
    useState<PublicProfileData | null>(null);
  const [companyData, setCompanyData] = useState<PublicCompanyData | null>(
    null,
  );
  const [companyJobs, setCompanyJobs] = useState<PublicJobItem[]>([]);

  const [isOwner, setIsOwner] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // DB থেকে আসা লক স্টেট (না এলে propIsCardLocked fallback)
  const [dbCardLocked, setDbCardLocked] = useState<boolean | null>(null);
  const [unlockedKagazId, setUnlockedKagazId] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [verifyingPin, setVerifyingPin] = useState(false);

  const viewIncrementedForRef = useRef<string | null>(null);

  const effectiveLocked = dbCardLocked ?? propIsCardLocked;
  const isUnlocked = unlockedKagazId === kagazId || getSessionUnlocked(kagazId);

  useEffect(() => {
    if (!kagazId) return;

    let isMounted = true;

    async function incrementViewsOnce(
      targetId: string,
      type: "individual" | "organization",
    ) {
      if (typeof window === "undefined") return;
      if (viewIncrementedForRef.current === targetId) return;

      const sessionKey = `sutranet_viewed_${targetId}`;
      if (sessionStorage.getItem(sessionKey)) {
        viewIncrementedForRef.current = targetId;
        return;
      }

      sessionStorage.setItem(sessionKey, "1");
      viewIncrementedForRef.current = targetId;

      const { data: updatedCount, error } = await supabase.rpc(
        "increment_identity_views",
        { target_kagaz_id: targetId },
      );

      if (!isMounted || error) return;

      const nextCount = typeof updatedCount === "number" ? updatedCount : null;
      if (nextCount !== null) {
        if (type === "individual") {
          setIndividualData((prev) =>
            prev
              ? ({ ...prev, views_count: nextCount } as PublicProfileData)
              : prev,
          );
        } else {
          setCompanyData((prev) =>
            prev
              ? ({ ...prev, views_count: nextCount } as PublicCompanyData)
              : prev,
          );
        }
      }
    }

    async function loadPublicEntity() {
      const activeId =
        typeof window !== "undefined"
          ? localStorage.getItem("kagaz_active_id")
          : null;

      // ১. প্রথমে Individual (profiles টেবিল + profile_education) চেক করা হচ্ছে
      const { data: indData } = await supabase
        .from("profiles")
        .select("*, profile_education(*)")
        .eq("kagaz_id", kagazId)
        .maybeSingle();

      if (!isMounted) return;

      if (indData) {
        const locked = Boolean(
          (indData as Record<string, unknown>).is_card_locked,
        );
        setDbCardLocked(locked);
        setEntityType("individual");
        setIndividualData(indData as PublicProfileData);
        setIsOwner(
          Boolean(
            activeId &&
            (activeId === indData.id || activeId === indData.kagaz_id),
          ),
        );
        setLoading(false);

        const alreadyUnlocked = getSessionUnlocked(kagazId);
        if (!locked || alreadyUnlocked) {
          void incrementViewsOnce(indData.kagaz_id || kagazId, "individual");
        }
        return;
      }

      // ২. না পেলে Organization (company_profiles টেবিল) চেক করা হচ্ছে
      const { data: compData } = await supabase
        .from("company_profiles")
        .select("*")
        .eq("kagaz_id", kagazId)
        .maybeSingle();

      if (!isMounted) return;

      if (compData) {
        const { data: jobsData } = await supabase
          .from("company_jobs")
          .select("*")
          .eq("company_id", compData.id)
          .eq("status", "Open")
          .order("created_at", { ascending: false });

        if (!isMounted) return;

        setDbCardLocked(false);
        setEntityType("organization");
        setCompanyData(compData as PublicCompanyData);
        setCompanyJobs((jobsData as PublicJobItem[]) || []);
        setIsOwner(
          Boolean(
            activeId &&
            (activeId === compData.id || activeId === compData.kagaz_id),
          ),
        );
        setLoading(false);
        void incrementViewsOnce(compData.kagaz_id || kagazId, "organization");
        return;
      }

      // ৩. কোনোটিই না পাওয়া গেলে
      setDbCardLocked(false);
      setEntityType(null);
      setIsOwner(false);
      setLoading(false);
    }

    void loadPublicEntity();

    return () => {
      isMounted = false;
    };
  }, [kagazId, refreshTrigger]);

  const handleVerifyCardPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError("");

    if (!/^\d{6}$/.test(pinInput.trim())) {
      setPinError("Please enter a valid 6-digit Card PIN.");
      return;
    }

    setVerifyingPin(true);
    try {
      const res = await fetch("/api/card-pin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kagazId,
          pin: pinInput.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.unlocked) {
        setPinError(data.error || "Incorrect 6-digit Card PIN.");
        return;
      }

      if (typeof window !== "undefined") {
        sessionStorage.setItem(`sutranet_card_unlocked_${kagazId}`, "1");
      }
      setUnlockedKagazId(kagazId);
      setPinInput("");
      setRefreshTrigger((prev) => prev + 1);
    } catch {
      setPinError("Could not verify Card PIN right now. Please try again.");
    } finally {
      setVerifyingPin(false);
    }
  };

  const handleClosePrivacyModal = () => {
    setIsPrivacyOpen(false);
    setRefreshTrigger((prev) => prev + 1);
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-neutral-50 flex flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="h-7 w-7 animate-spin text-neutral-900" />
        <p className="text-xs font-mono uppercase tracking-widest text-neutral-500 text-center">
          Verifying SutraNet Identity...
        </p>
      </div>
    );
  }

  if (!entityType || (!individualData && !companyData)) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-neutral-50 flex items-center justify-center p-3 sm:p-4">
        <div className="max-w-md w-full bg-white border border-neutral-300 p-6 sm:p-8 text-center rounded-sm shadow-sm space-y-4">
          <div className="h-12 w-12 bg-neutral-100 border border-neutral-200 rounded-full flex items-center justify-center mx-auto">
            <ShieldAlert className="h-6 w-6 text-neutral-700" />
          </div>
          <h1 className="text-base sm:text-lg font-serif font-bold text-neutral-950">
            Identity Not Found
          </h1>
          <p className="text-xs text-neutral-600 leading-relaxed wrap-break-word">
            No verified SutraNet record matches ID{" "}
            <span className="font-mono font-bold text-neutral-900">
              {kagazId}
            </span>
            . Check your SutraNet ID, QR code, or sign in to view your verified
            status and saved profile.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
            <Link
              href="/auth"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 bg-neutral-950 text-white text-xs font-mono uppercase rounded-xs hover:bg-neutral-800 transition-colors"
            >
              <span>Check Status / Sign In</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 border border-neutral-300 bg-white text-neutral-900 text-xs font-mono uppercase rounded-xs hover:bg-neutral-50 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to SutraNet</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const shouldGateCard =
    entityType === "individual" && effectiveLocked && !isUnlocked;

  const canShowPhoneInPreview =
    Boolean(individualData?.phone) &&
    individualData?.public_visibility?.phone !== false;

  return (
    <div className="min-h-[calc(100vh-64px)] bg-neutral-100 text-neutral-900 flex flex-col justify-between overflow-x-hidden">
      <main className="max-w-4xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <span className="text-[9.5px] sm:text-[10px] font-mono uppercase tracking-widest text-neutral-600 bg-white px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xs border border-neutral-300 shadow-2xs">
            {shouldGateCard
              ? "🔒 Basic Preview • PIN Required for Full Profile"
              : "● Official Verified Public Record"}
          </span>
        </div>

        {shouldGateCard && individualData ? (
          <div className="max-w-xl mx-auto my-6 space-y-4">
            {/* Basic Preview Card (Name, Title, Masked ID, Verified Badge, Phone) */}
            <div className="bg-white border border-neutral-300 rounded-sm p-5 sm:p-6 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-emerald-700">
                    {individualData.is_verified && (
                      <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>
                      {individualData.is_verified
                        ? "Verified Identity"
                        : "Public Preview"}
                    </span>
                  </div>
                  <h1 className="text-lg sm:text-xl font-serif font-bold text-neutral-950 truncate">
                    {individualData.full_name || "SutraNet Member"}
                  </h1>
                  <p className="text-xs text-neutral-600 truncate">
                    {individualData.title || "Individual Identity"}
                  </p>
                </div>

                <span className="text-[11px] font-mono text-neutral-700 bg-neutral-100 border border-neutral-200 px-2.5 py-1 rounded-xs shrink-0">
                  {maskSutraNetId(individualData.kagaz_id || kagazId)}
                </span>
              </div>

              {canShowPhoneInPreview && (
                <div className="pt-2 border-t border-neutral-100 flex items-center gap-2 text-xs font-mono text-neutral-800">
                  <Phone className="h-3.5 w-3.5 text-neutral-500 shrink-0" />
                  <span>{individualData.phone}</span>
                </div>
              )}
            </div>

            {/* 6-Digit Card PIN Gate */}
            <div className="bg-white border border-neutral-300 rounded-sm p-6 sm:p-7 shadow-sm space-y-5">
              <div className="h-11 w-11 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
                <Lock className="h-5 w-5 text-amber-700" />
              </div>

              <div className="text-center space-y-1.5">
                <p className="text-[10px] font-mono uppercase tracking-widest text-amber-700 flex items-center justify-center gap-1">
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>6-Digit Card Access PIN</span>
                </p>
                <h2 className="text-base sm:text-lg font-serif font-bold text-neutral-950">
                  Unlock Full Profile Details
                </h2>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Bio, address, education, experience, and links are protected.
                  Enter the 6-digit Card PIN to view everything.
                </p>
              </div>

              <form onSubmit={handleVerifyCardPin} className="space-y-3.5">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={pinInput}
                  onChange={(e) => {
                    setPinError("");
                    setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                  }}
                  placeholder="••••••"
                  className="w-full border border-neutral-300 bg-neutral-50 px-4 py-3 text-center text-xl font-mono font-bold tracking-[0.45em] text-neutral-950 outline-none focus:border-neutral-950 focus:bg-white rounded-xs"
                />

                {pinError && (
                  <p className="text-center text-[11px] font-mono text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-xs">
                    {pinError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={verifyingPin || pinInput.length !== 6}
                  className="w-full inline-flex items-center justify-center gap-2 bg-neutral-950 text-white py-3 text-xs font-mono uppercase tracking-wider rounded-xs hover:bg-neutral-800 disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {verifyingPin ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Verifying PIN...</span>
                    </>
                  ) : (
                    <>
                      <span>Unlock Full Profile</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        ) : entityType === "individual" && individualData ? (
          <PublicIndividualView profile={individualData} />
        ) : companyData ? (
          <PublicCompanyView company={companyData} openJobs={companyJobs} />
        ) : null}
      </main>

      <footer
        className={`border-t border-neutral-200 bg-white py-5 mt-8 sm:mt-12 text-center px-4 ${
          isOwner ? "pb-20 sm:pb-5" : ""
        }`}
      >
        <p className="text-[11px] font-mono text-neutral-500">
          Verified Digital Identity Powered by{" "}
          <span className="font-bold text-neutral-900">SutraNet</span>
        </p>
      </footer>

      {/* Floating Customize Visibility Button (Only for Owner) */}
      {isOwner && (
        <button
          type="button"
          onClick={() => setIsPrivacyOpen(true)}
          className="fixed bottom-3.5 right-3.5 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 bg-neutral-950 text-white text-[10px] sm:text-xs font-mono uppercase tracking-wider rounded-full border border-neutral-700 shadow-xl hover:bg-neutral-800 active:scale-95 transition-all cursor-pointer"
        >
          <SlidersHorizontal className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-400 shrink-0" />
          <span className="sm:hidden">Visibility</span>
          <span className="hidden sm:inline">Customize Visibility</span>
        </button>
      )}

      {isOwner && entityType === "individual" && (
        <IndividualPrivacyModal
          isOpen={isPrivacyOpen}
          onClose={handleClosePrivacyModal}
          profileId={kagazId}
        />
      )}

      {isOwner && entityType === "organization" && (
        <CompanyPrivacyModal
          isOpen={isPrivacyOpen}
          onClose={handleClosePrivacyModal}
          companyId={kagazId}
        />
      )}
    </div>
  );
}

export default function PublicIdentityClient({
  kagazId,
  isCardLocked,
}: PublicIdentityClientProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-64px)] bg-neutral-50 flex flex-col items-center justify-center gap-3 px-4">
          <Loader2 className="h-7 w-7 animate-spin text-neutral-900" />
          <p className="text-xs font-mono uppercase tracking-widest text-neutral-500 text-center">
            Loading Identity...
          </p>
        </div>
      }
    >
      <PublicIdentityContent kagazId={kagazId} isCardLocked={isCardLocked} />
    </Suspense>
  );
}
