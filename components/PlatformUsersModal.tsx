// components/PlatformUsersModal.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  X,
  Users,
  User,
  Building2,
  ShieldCheck,
  ArrowUpRight,
  Loader2,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

interface PlatformUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalUsers: number;
}

interface PublicMember {
  id: string;
  kagaz_id: string;
  name: string;
  subtitle: string;
  avatarUrl: string;
  role: "individual" | "organization";
  isVerified: boolean;
}

export default function PlatformUsersModal({
  isOpen,
  onClose,
  totalUsers,
}: PlatformUsersModalProps) {
  const [members, setMembers] = useState<PublicMember[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    async function fetchRecentMembers() {
      setLoading(true);
      try {
        // শুধুমাত্র তোমার টেবিলের আসল পাবলিক কলামগুলোই আনা হচ্ছে
        const [{ data: indList }, { data: orgList }] = await Promise.all([
          supabase
            .from("profiles")
            .select(
              "id, kagaz_id, full_name, title, sector, avatar_url, is_verified, created_at",
            )
            .order("created_at", { ascending: false })
            .limit(10),
          supabase
            .from("company_profiles")
            .select(
              "id, kagaz_id, company_name, business_category, industry, logo_url, is_verified, created_at",
            )
            .order("created_at", { ascending: false })
            .limit(10),
        ]);

        const combined: PublicMember[] = [];

        if (indList) {
          indList.forEach((item) => {
            if (!item.full_name || !item.kagaz_id) return;
            combined.push({
              id: item.id,
              kagaz_id: item.kagaz_id,
              name: item.full_name,
              subtitle: item.title || item.sector || "Individual Identity",
              avatarUrl: item.avatar_url || "",
              role: "individual",
              isVerified: Boolean(item.is_verified),
            });
          });
        }

        if (orgList) {
          orgList.forEach((item) => {
            if (!item.company_name || !item.kagaz_id) return;
            combined.push({
              id: item.id,
              kagaz_id: item.kagaz_id,
              name: item.company_name,
              subtitle:
                item.business_category ||
                item.industry ||
                "Registered Enterprise",
              avatarUrl: item.logo_url || "",
              role: "organization",
              isVerified: Boolean(item.is_verified),
            });
          });
        }

        // ভেরিফাইড মেম্বারদের আগে রেখে সর্বোচ্চ ১২ জন দেখানো হচ্ছে
        combined.sort((a, b) => Number(b.isVerified) - Number(a.isVerified));

        if (isMounted) {
          setMembers(combined.slice(0, 12));
        }
      } catch (err) {
        console.error("Failed to fetch public members:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchRecentMembers();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-neutral-300 w-full max-w-lg rounded-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-neutral-200 bg-neutral-50">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-emerald-600 shrink-0" />
            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-950">
                SutraNet Active Community
              </h3>
              <p className="text-[11px] text-neutral-500">
                {totalUsers.toLocaleString()} active identities &amp; businesses
                on the network
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-500 hover:text-neutral-950 rounded-xs cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Members List */}
        <div className="p-4 sm:p-5 max-h-[65vh] overflow-y-auto space-y-2.5">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs font-mono text-neutral-500">
              <Loader2 className="h-5 w-5 animate-spin text-neutral-900" />
              <span>Loading network members...</span>
            </div>
          ) : members.length === 0 ? (
            <p className="text-center text-xs text-neutral-500 py-8">
              No public profiles available yet.
            </p>
          ) : (
            members.map((member) => (
              <Link
                key={`${member.role}-${member.id}`}
                href={`/p/${member.kagaz_id}`}
                onClick={onClose}
                className="group flex items-center justify-between gap-3 p-3 border border-neutral-200/80 hover:border-neutral-950 bg-neutral-50/40 hover:bg-white rounded-xs transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xs border border-neutral-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                    {member.avatarUrl ? (
                      <img
                        src={member.avatarUrl}
                        alt={member.name}
                        className="h-full w-full object-cover"
                      />
                    ) : member.role === "organization" ? (
                      <Building2 className="h-4 w-4 text-neutral-500" />
                    ) : (
                      <User className="h-4 w-4 text-neutral-500" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-medium text-neutral-950 truncate">
                        {member.name}
                      </p>
                      {member.isVerified && (
                        <span
                          title="Verified Identity"
                          className="inline-flex items-center gap-0.5 text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-xs shrink-0"
                        >
                          <ShieldCheck className="h-3 w-3" />
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-neutral-500 truncate">
                      {member.subtitle} •{" "}
                      <span className="font-mono uppercase text-[10px]">
                        {member.role === "organization"
                          ? "Enterprise"
                          : "Individual"}
                      </span>
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase text-neutral-400 group-hover:text-neutral-950 shrink-0">
                  <span className="hidden sm:inline">View</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))
          )}
        </div>

        {/* Footer Links */}
        <div className="px-4 sm:px-5 py-3 border-t border-neutral-200 bg-neutral-50 flex items-center justify-between gap-2 text-[11px] font-mono">
          <Link
            href="/find-talent"
            onClick={onClose}
            className="text-neutral-700 hover:text-neutral-950 underline"
          >
            Explore All Talent →
          </Link>
          <Link
            href="/find-enterprise"
            onClick={onClose}
            className="text-neutral-700 hover:text-neutral-950 underline"
          >
            Explore Enterprises →
          </Link>
        </div>
      </div>
    </div>
  );
}
