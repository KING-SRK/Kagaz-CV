"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  CreditCard,
  Info,
  Shield,
} from "lucide-react";
import { toPng } from "html-to-image";
import { supabase } from "@/lib/supabaseClient";
import { getIndividualProfile } from "@/lib/individualService";
import { PVC_CARD_PRICE } from "@/lib/pvcCardOrder";
import SmartCard, { CardDesignType } from "./SmartCard";
import CardPinModal from "./components/CardPinModal";

function isSet(val?: string | null): boolean {
  if (!val) return false;
  const clean = val.trim().toLowerCase();
  return (
    clean !== "" &&
    clean !== "not set" &&
    clean !== "dd/mm/yyyy" &&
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

export default function CardSection() {
  const [kagazId, setKagazId] = useState("");
  const [role, setRole] = useState("individual");
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [isCardPinOpen, setIsCardPinOpen] = useState(false);
  const [isCardLocked, setIsCardLocked] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const defaultDesign: CardDesignType = "duo-split";

  const CARD_WIDTH = 440;
  const CARD_HEIGHT = 265;

  const [cardData, setCardData] = useState({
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

  const hasValidId = isSet(kagazId);
  const hasValidName = isSet(cardData.name);
  const hasValidPhone = isSet(cardData.phone);
  const hasValidDob = isSet(cardData.dob);
  const hasValidGender = isSet(cardData.gender);
  const hasValidAvatar = isSet(cardData.avatarUrl);

  const missingFields = (() => {
    const list: string[] = [];
    if (!hasValidName) list.push("name");
    if (!hasValidPhone) list.push("phone number");
    if (!hasValidDob) list.push("date of birth");
    if (!hasValidGender) list.push("gender");
    if (!hasValidAvatar) list.push("profile photo");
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

  useEffect(() => {
    async function fetchData() {
      const activeId = localStorage.getItem("kagaz_active_id");
      const activeRole = localStorage.getItem("kagaz_role") || "individual";

      if (!activeId) return;

      setRole(activeRole);

      const { data } = await getIndividualProfile(activeId);

      if (data) {
        setKagazId(data.kagaz_id || "");
        setIsCardLocked(
          Boolean((data as { is_card_locked?: boolean }).is_card_locked),
        );

        const primaryLoc = data.profile_locations?.[0];
        const formattedAddress =
          primaryLoc?.city && primaryLoc?.state
            ? `${primaryLoc.city}, ${primaryLoc.state}`
            : primaryLoc?.address_line || "Not Set";

        setCardData({
          name: data.full_name?.trim() || "Not Set",
          phone: data.phone?.trim() || "Not Set",
          avatarUrl: data.avatar_url || "",
          title: data.title?.trim() || "Not Set",
          dob: data.dob?.trim() || "Not Set",
          gender: data.gender?.trim() ? data.gender.toUpperCase() : "Not Set",
          tagline: data.role === "organization" ? "Commercial Hub" : "",
          address: formattedAddress,
          email: data.email?.trim() || "Not Set",
        });
      } else {
        const { data: directData } = await supabase
          .from("profiles")
          .select(
            "id, kagaz_id, full_name, phone, role, avatar_url, title, dob, gender, address_line, city, state, is_card_locked",
          )
          .or(`id.eq.${activeId},kagaz_id.eq.${activeId}`)
          .maybeSingle();

        if (directData) {
          setKagazId(directData.kagaz_id || "");
          setIsCardLocked(Boolean(directData.is_card_locked));

          const fallbackAddress =
            directData.city && directData.state
              ? `${directData.city}, ${directData.state}`
              : directData.address_line || "Not Set";

          setCardData({
            name: directData.full_name?.trim() || "Not Set",
            phone: directData.phone?.trim() || "Not Set",
            avatarUrl: directData.avatar_url || "",
            title: directData.title?.trim() || "Not Set",
            dob: directData.dob?.trim() || "Not Set",
            gender: directData.gender?.trim()
              ? directData.gender.toUpperCase()
              : "Not Set",
            tagline: directData.role === "organization" ? "Commercial Hub" : "",
            address: fallbackAddress,
            email: "Not Set",
          });
        }
      }
    }

    void fetchData();

    const handleCardUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        const updated = customEvent.detail;

        const primaryLoc = updated.profile_locations?.[0];
        const locStr =
          primaryLoc?.city && primaryLoc?.state
            ? `${primaryLoc.city}, ${primaryLoc.state}`
            : primaryLoc?.address_line || undefined;

        setCardData((prev) => ({
          ...prev,
          name:
            updated.full_name !== undefined
              ? updated.full_name?.trim() || "Not Set"
              : prev.name,
          phone:
            updated.phone !== undefined
              ? updated.phone?.trim() || "Not Set"
              : prev.phone,
          title:
            updated.title !== undefined
              ? updated.title?.trim() || "Not Set"
              : prev.title,
          dob:
            updated.dob !== undefined
              ? updated.dob?.trim() || "Not Set"
              : prev.dob,
          avatarUrl: updated.avatar_url ?? prev.avatarUrl,
          gender: updated.gender?.trim()
            ? updated.gender.toUpperCase()
            : prev.gender,
          ...(locStr !== undefined && { address: locStr || "Not Set" }),
        }));
      }
    };

    window.addEventListener("profile-updated", handleCardUpdate);

    return () => {
      window.removeEventListener("profile-updated", handleCardUpdate);
    };
  }, []);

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
          "Complete your required profile details to download the card.",
      );
      return;
    }

    const frontEl = document.getElementById("card-front-side");
    const backEl = document.getElementById("card-back-side");

    if (!frontEl || !backEl) return;

    try {
      setDownloading(true);
      setDownloadNotice(null);

      const frontDataUrl = await toPng(frontEl, {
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

      const frontLink = document.createElement("a");
      frontLink.download = `${kagazId}-Front.png`;
      frontLink.href = frontDataUrl;
      frontLink.click();

      await new Promise((resolve) => setTimeout(resolve, 400));

      const backDataUrl = await toPng(backEl, {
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

      const backLink = document.createElement("a");
      backLink.download = `${kagazId}-Back.png`;
      backLink.href = backDataUrl;
      backLink.click();
    } catch (err) {
      console.error("Failed to download card images:", err);
      showNotice("Could not download card right now. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* ১. মূল স্মার্ট কার্ড (অটো-স্কেল রেসপন্সিভ র‍্যাপার) */}
      <div
        ref={wrapperRef}
        style={{ height: `${CARD_HEIGHT * scale}px` }}
        className="w-full max-w-110 flex items-center justify-center relative"
      >
        <div
          ref={cardRef}
          style={{
            width: `${CARD_WIDTH}px`,
            height: `${CARD_HEIGHT}px`,
            ...(scale < 1
              ? {
                  transform: `scale(${scale})`,
                  transformOrigin: "center center",
                }
              : {}),
          }}
          className="shrink-0 flex items-center justify-center"
        >
          <SmartCard
            role={role}
            kagazId={kagazId}
            design={defaultDesign}
            data={cardData}
          />
        </div>
      </div>

      {/* ২. কুইক অ্যাকশন বাটন বার */}
      <div className="w-full max-w-95 sm:max-w-110 grid grid-cols-2 gap-2 mt-5 px-2 sm:px-0">
        <button
          type="button"
          onClick={handleCopyLink}
          className="flex items-center justify-center gap-1.5 border border-neutral-300 bg-white py-2.5 px-3 text-[11px] font-mono uppercase text-neutral-800 hover:bg-neutral-50 transition-colors shadow-xs cursor-pointer rounded-xs"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-neutral-600 shrink-0" />
          )}
          <span className="truncate">{copied ? "Copied" : "Copy Link"}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadCard}
          disabled={!canDownloadCard || downloading}
          title={missingReason || "Download Smart Card (Front & Back)"}
          className={`flex items-center justify-center gap-1.5 border py-2.5 px-3 text-[11px] font-mono uppercase transition-colors shadow-xs rounded-xs ${
            canDownloadCard && !downloading
              ? "border-neutral-900 bg-neutral-900 text-white hover:bg-neutral-800 cursor-pointer"
              : "border-neutral-300 bg-neutral-100 text-neutral-400 cursor-not-allowed"
          }`}
        >
          {downloading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-white shrink-0" />
          ) : (
            <Download className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="truncate">
            {downloading ? "Saving..." : "Download"}
          </span>
        </button>

        <Link
          href="/dashboard/order-card"
          className="flex items-center justify-center gap-1.5 border border-amber-500 bg-amber-50 hover:bg-amber-500 text-amber-950 hover:text-white py-2.5 px-3 text-[11px] font-mono font-bold uppercase transition-colors shadow-xs rounded-xs"
        >
          <CreditCard className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Order PVC (₹{PVC_CARD_PRICE})</span>
        </Link>

        <Link
          href={kagazId ? `/p/${kagazId}` : "#"}
          aria-disabled={!kagazId}
          onClick={(e) => {
            if (!kagazId) {
              e.preventDefault();
              showNotice("No SutraNet ID available for the public page.");
            }
          }}
          className={`flex items-center justify-center gap-1.5 border py-2.5 px-3 text-[11px] font-mono font-bold uppercase transition-colors shadow-xs rounded-xs ${
            kagazId
              ? "border-emerald-600 bg-emerald-50/70 hover:bg-emerald-600 text-emerald-900 hover:text-white"
              : "border-neutral-200 bg-neutral-100 text-neutral-400 pointer-events-none"
          }`}
        >
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Public Page</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            if (!hasValidId) {
              showNotice("No SutraNet ID found for card security settings.");
              return;
            }
            setIsCardPinOpen(true);
          }}
          className={`col-span-2 flex items-center justify-center gap-1.5 border py-2.5 px-3 text-[11px] font-mono font-semibold uppercase transition-colors shadow-xs cursor-pointer rounded-xs ${
            isCardLocked
              ? "border-amber-500 bg-amber-950 text-amber-100 hover:bg-amber-900"
              : "border-emerald-700 bg-emerald-950 text-emerald-100 hover:bg-emerald-900"
          }`}
        >
          <Shield className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {isCardLocked
              ? "Card Locked • 6-Digit PIN"
              : "Card Security & 6-Digit PIN"}
          </span>
        </button>
      </div>

      {/* 🔔 Status hint explaining why card download is locked */}
      {missingReason && (
        <div className="mt-2.5 w-full max-w-95 sm:max-w-110 px-2 sm:px-0">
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

      <CardPinModal
        isOpen={isCardPinOpen}
        onClose={() => setIsCardPinOpen(false)}
        profileId={kagazId}
        onLockChange={(locked) => setIsCardLocked(locked)}
      />
    </div>
  );
}
