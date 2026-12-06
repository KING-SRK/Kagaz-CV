// components/home/QuickVerifyModal.tsx
"use client";

import { useState } from "react";
import {
  X,
  Search,
  Loader2,
  ShieldCheck,
  ShieldAlert,
  MapPin,
  Calendar,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultId?: string | null;
}

interface VerifiedRecord {
  kagaz_id: string;
  name: string;
  role: "individual" | "organization";
  headline: string | null;
  location: string | null;
  email: string | null;
  phone: string | null;
  is_verified: boolean;
  created_at: string | null;
  est_year?: string | null;
}

function maskEmail(email: string | null): string | null {
  if (!email || !email.includes("@")) return null;
  const [local, domain] = email.split("@");
  if (local.length <= 2) return `${local[0] || "*"}***@${domain}`;
  return `${local.slice(0, 2)}****@${domain}`;
}

function maskPhoneLastFour(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\s+/g, "").trim();
  if (!digits) return null;
  if (digits.length <= 4) return digits;
  return `••••••${digits.slice(-4)}`;
}

export default function QuickVerifyModal({
  isOpen,
  onClose,
  defaultId,
}: Props) {
  const [queryId, setQueryId] = useState(defaultId ?? "");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [record, setRecord] = useState<VerifiedRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = queryId.trim().toUpperCase();
    if (!cleaned) {
      setErrorMsg("Please enter a valid SutraNet ID.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setSearched(false);
    setRecord(null);

    try {
      const [
        { data: indList, error: indError },
        { data: orgList, error: orgError },
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select(
            "kagaz_id, full_name, title, sector, email, phone, city, state, country, is_verified, created_at, public_visibility",
          )
          .ilike("kagaz_id", cleaned)
          .limit(1),
        supabase
          .from("company_profiles")
          .select(
            "kagaz_id, company_name, industry, business_category, email, phone, est_year, branches, is_verified, created_at, public_visibility",
          )
          .ilike("kagaz_id", cleaned)
          .limit(1),
      ]);

      if (indError) console.error("Profiles lookup error:", indError.message);
      if (orgError) console.error("Company lookup error:", orgError.message);

      const ind = indList?.[0];
      const org = orgList?.[0];

      if (ind) {
        const vis = (ind.public_visibility as Record<string, boolean>) || {};
        const locationParts = [ind.city, ind.state, ind.country].filter(
          Boolean,
        );

        setRecord({
          kagaz_id: ind.kagaz_id,
          name: ind.full_name || "SutraNet Member",
          role: "individual",
          headline: ind.title || ind.sector || null,
          location:
            vis.address !== false && locationParts.length > 0
              ? locationParts.join(", ")
              : null,
          email: vis.email !== false ? ind.email || null : null,
          phone: vis.phone !== false ? ind.phone || null : null,
          is_verified: Boolean(ind.is_verified),
          created_at: ind.created_at || null,
        });
      } else if (org) {
        const vis = (org.public_visibility as Record<string, boolean>) || {};
        const firstBranch =
          Array.isArray(org.branches) && org.branches.length > 0
            ? (org.branches[0] as Record<string, string>)
            : null;
        const branchLocation = firstBranch
          ? [firstBranch.city, firstBranch.state, firstBranch.country]
              .filter(Boolean)
              .join(", ") || firstBranch.address
          : null;

        setRecord({
          kagaz_id: org.kagaz_id || cleaned,
          name: org.company_name || "Registered Organization",
          role: "organization",
          headline: org.industry || org.business_category || null,
          location: vis.branches !== false ? branchLocation || null : null,
          email: vis.contacts !== false ? org.email || null : null,
          phone: vis.contacts !== false ? org.phone || null : null,
          is_verified: Boolean(org.is_verified),
          created_at: org.created_at || null,
          est_year: org.est_year || null,
        });
      } else {
        setRecord(null);
      }

      setSearched(true);
    } catch (err) {
      console.error("Verification lookup error:", err);
      setErrorMsg("Unable to check status right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    setErrorMsg("");
    setSearched(false);
    setRecord(null);
    onClose();
  };

  const maskedEmail = record ? maskEmail(record.email) : null;
  const maskedPhone = record ? maskPhoneLastFour(record.phone) : null;
  const memberSince = record?.created_at
    ? new Date(record.created_at).toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs px-4">
      <div className="w-full max-w-md bg-white border border-neutral-900 rounded-xs shadow-2xl overflow-hidden">
        {/* মডাল হেডার */}
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between bg-[#FDFCFB]">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">
              Identity Verification
            </span>
            <h3 className="text-lg font-serif text-neutral-950">
              Verify SutraNet ID
            </h3>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="p-1.5 text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 rounded-xs cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* সার্চ ফর্ম ও রেজাল্ট */}
        <div className="p-5 space-y-5">
          <form onSubmit={handleVerify} className="space-y-2.5">
            <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-600">
              Enter SutraNet ID to inspect status
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={queryId}
                onChange={(e) => setQueryId(e.target.value)}
                placeholder="e.g. SN-96353-70085"
                className="flex-1 border border-neutral-300 focus:border-neutral-950 outline-hidden px-3 py-2 text-xs font-mono uppercase tracking-wider text-neutral-950 rounded-xs"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-1.5 bg-neutral-950 text-white px-4 py-2 text-xs font-mono uppercase tracking-wider hover:bg-neutral-800 transition-colors cursor-pointer rounded-xs disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                <span>Verify</span>
              </button>
            </div>
            {errorMsg && (
              <p className="text-[11px] font-mono text-red-600">{errorMsg}</p>
            )}
          </form>

          {/* কোনো রেকর্ড না পাওয়া গেলে */}
          {searched && !record && !errorMsg && (
            <div className="border border-red-200 bg-red-50/70 p-4 rounded-xs text-center space-y-1">
              <p className="text-xs font-mono font-bold uppercase text-red-700">
                No Record Found
              </p>
              <p className="text-xs text-neutral-600">
                No individual or organization is registered with ID{" "}
                <span className="font-mono font-semibold text-neutral-900">
                  {queryId.trim().toUpperCase()}
                </span>
                .
              </p>
            </div>
          )}

          {/* রেকর্ড পাওয়া গেলে ক্লিন টাইপোগ্রাফিক ভেরিফিকেশন কার্ড */}
          {searched && record && (
            <div className="border border-neutral-300 bg-[#FDFCFB] rounded-xs overflow-hidden">
              {/* স্ট্যাটাস ব্যানার */}
              <div
                className={`px-4 py-2.5 flex items-center justify-between border-b ${
                  record.is_verified
                    ? "bg-emerald-950 text-emerald-100 border-emerald-900"
                    : "bg-amber-50 text-amber-900 border-amber-200"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider font-bold">
                  {record.is_verified ? (
                    <>
                      <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                      <span>Verified Identity</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>Unverified Record</span>
                    </>
                  )}
                </div>
                <span className="text-[10px] font-mono opacity-80">
                  {record.kagaz_id}
                </span>
              </div>

              {/* কোনো ছবি বা খালি আইকন বক্স ছাড়াই ক্লিন প্রফেশনাল বিবরণ */}
              <div className="p-4 space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 bg-neutral-900 text-white text-[9px] font-mono uppercase tracking-wider rounded-xs">
                      {record.role}
                    </span>
                    {record.est_year && (
                      <span className="px-2 py-0.5 bg-neutral-100 border border-neutral-200 text-neutral-600 text-[9px] font-mono rounded-xs">
                        Est. {record.est_year}
                      </span>
                    )}
                  </div>

                  <h4 className="text-base font-serif font-semibold text-neutral-950 pt-0.5">
                    {record.name}
                  </h4>

                  {record.headline && (
                    <p className="text-xs text-neutral-600">
                      {record.headline}
                    </p>
                  )}
                </div>

                {/* প্রাইভেসি-মাস্কড ফিল্ডস */}
                <div className="border-t border-neutral-200 pt-3 grid grid-cols-2 gap-3 text-[11px]">
                  {maskedEmail && (
                    <div>
                      <span className="block text-[9.5px] font-mono uppercase text-neutral-400">
                        Email
                      </span>
                      <span className="font-mono text-neutral-800">
                        {maskedEmail}
                      </span>
                    </div>
                  )}

                  {maskedPhone && (
                    <div>
                      <span className="block text-[9.5px] font-mono uppercase text-neutral-400">
                        Phone
                      </span>
                      <span className="font-mono text-neutral-800">
                        {maskedPhone}
                      </span>
                    </div>
                  )}

                  {record.location && (
                    <div className="flex items-start gap-1 text-neutral-700">
                      <MapPin className="h-3.5 w-3.5 text-neutral-400 shrink-0 mt-0.5" />
                      <span className="truncate">{record.location}</span>
                    </div>
                  )}

                  {memberSince && (
                    <div className="flex items-start gap-1 text-neutral-700">
                      <Calendar className="h-3.5 w-3.5 text-neutral-400 shrink-0 mt-0.5" />
                      <span>Joined {memberSince}</span>
                    </div>
                  )}
                </div>

                <Link
                  href={`/p/${encodeURIComponent(record.kagaz_id)}`}
                  onClick={resetAndClose}
                  className="w-full py-2.5 bg-neutral-950 text-white text-[11px] font-mono uppercase tracking-wider rounded-xs hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>Open Full Public Profile</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
