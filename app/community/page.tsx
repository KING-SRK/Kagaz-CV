// app/community/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ShieldCheck,
  User,
  Building2,
  ArrowUpRight,
  Loader2,
  ChevronDown,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

interface CommunityMember {
  id: string;
  kagaz_id: string;
  name: string;
  subtitle: string;
  avatarUrl: string;
  role: "individual" | "organization";
  isVerified: boolean;
  createdAt: string;
}

const PAGE_SIZE = 20;

export default function CommunityDirectoryPage() {
  const [allMembers, setAllMembers] = useState<CommunityMember[]>([]);
  const [totalNetworkUsers, setTotalNetworkUsers] = useState<number | null>(
    null,
  );
  const [loading, setLoading] = useState<boolean>(true);

  const [activeFilter, setActiveFilter] = useState<
    "all" | "verified" | "individual" | "organization"
  >("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  useEffect(() => {
    let isMounted = true;

    async function fetchCommunityData() {
      setLoading(true);
      try {
        const [{ data: totalCount }, { data: indList }, { data: orgList }] =
          await Promise.all([
            supabase.rpc("get_total_platform_users"),
            supabase
              .from("profiles")
              .select(
                "id, kagaz_id, full_name, title, sector, avatar_url, is_verified, created_at",
              )
              .order("created_at", { ascending: false })
              .limit(300),
            supabase
              .from("company_profiles")
              .select(
                "id, kagaz_id, company_name, business_category, industry, logo_url, is_verified, created_at",
              )
              .order("created_at", { ascending: false })
              .limit(300),
          ]);

        if (!isMounted) return;

        if (totalCount !== null) {
          setTotalNetworkUsers(Number(totalCount));
        }

        const combined: CommunityMember[] = [];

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
              createdAt: item.created_at || "",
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
              createdAt: item.created_at || "",
            });
          });
        }

        combined.sort((a, b) => {
          if (Number(b.isVerified) !== Number(a.isVerified)) {
            return Number(b.isVerified) - Number(a.isVerified);
          }
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });

        setAllMembers(combined);
      } catch (err) {
        console.error("Failed to load community directory:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchCommunityData();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return allMembers.filter((member) => {
      if (activeFilter === "verified" && !member.isVerified) return false;
      if (activeFilter === "individual" && member.role !== "individual")
        return false;
      if (activeFilter === "organization" && member.role !== "organization")
        return false;

      if (!q) return true;

      return (
        member.name.toLowerCase().includes(q) ||
        member.subtitle.toLowerCase().includes(q) ||
        member.kagaz_id.toLowerCase().includes(q)
      );
    });
  }, [allMembers, activeFilter, searchQuery]);

  const visibleMembers = filteredMembers.slice(0, visibleCount);
  const hasMore = visibleCount < filteredMembers.length;

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-neutral-950 overflow-x-hidden">
      <main className="max-w-4xl mx-auto px-3.5 sm:px-6 py-6 sm:py-10 space-y-4 sm:space-y-5">
        {/* রেসপন্সিভ হেডার */}
        <div className="border-b border-neutral-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span className="truncate">
                {totalNetworkUsers !== null
                  ? `${totalNetworkUsers.toLocaleString()} Active Network Users`
                  : "Network Ledger"}
              </span>
            </div>
            <h1 className="text-lg sm:text-2xl font-serif text-neutral-950 mt-0.5 truncate">
              SutraNet Members Directory
            </h1>
          </div>

          <Link
            href="/auth"
            className="inline-flex items-center justify-center gap-1.5 bg-neutral-950 text-white px-3.5 py-2 text-[11px] font-mono uppercase tracking-wider hover:bg-neutral-800 rounded-xs w-full sm:w-auto shrink-0 transition-colors"
          >
            <span>Join Network</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          </Link>
        </div>

        {/* রেসপন্সিভ ফিল্টার ট্যাব ও সার্চ বার */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
          {/* ফিল্টার ট্যাবস (মোবাইলে সুন্দর গ্রিড/র‍্যাপ) */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5">
            {[
              { key: "all", label: `All (${allMembers.length})` },
              {
                key: "verified",
                label: `Verified (${allMembers.filter((m) => m.isVerified).length})`,
              },
              {
                key: "individual",
                label: `Individuals (${allMembers.filter((m) => m.role === "individual").length})`,
              },
              {
                key: "organization",
                label: `Enterprises (${allMembers.filter((m) => m.role === "organization").length})`,
              },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveFilter(
                    tab.key as
                      | "all"
                      | "verified"
                      | "individual"
                      | "organization",
                  );
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`px-2.5 py-1.5 sm:py-1 text-[10.5px] sm:text-[11px] font-mono uppercase rounded-xs border transition-colors cursor-pointer text-center truncate ${
                  activeFilter === tab.key
                    ? "bg-neutral-950 text-white border-neutral-950 font-medium"
                    : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* সার্চ ইনপুট */}
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search name, role, ID..."
              className="w-full border border-neutral-200 bg-white pl-8 pr-3 py-1.5 text-xs font-mono outline-none focus:border-neutral-950 rounded-xs"
            />
          </div>
        </div>

        {/* কম্প্যাক্ট রেসপন্সিভ লিস্ট টেবিল */}
        {loading ? (
          <div className="py-14 flex items-center justify-center gap-2 text-xs font-mono text-neutral-500">
            <Loader2 className="h-4 w-4 animate-spin text-neutral-900" />
            <span>Loading members...</span>
          </div>
        ) : visibleMembers.length === 0 ? (
          <div className="border border-neutral-200 bg-white p-8 text-center text-xs font-mono text-neutral-500 rounded-xs">
            No matching profiles found.
          </div>
        ) : (
          <div className="border border-neutral-200 bg-white divide-y divide-neutral-100 rounded-xs">
            {visibleMembers.map((member) => (
              <Link
                key={`${member.role}-${member.id}`}
                href={`/p/${member.kagaz_id}`}
                className="group flex items-center justify-between gap-2.5 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 hover:bg-neutral-50 active:bg-neutral-100/70 transition-colors"
              >
                {/* বামপাশ: অ্যাভাটার + নাম + পদবী */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                  <div className="h-8 w-8 sm:h-8 sm:w-8 rounded-xs border border-neutral-200 bg-neutral-50 flex items-center justify-center overflow-hidden shrink-0">
                    {member.avatarUrl ? (
                      <img
                        src={member.avatarUrl}
                        alt={member.name}
                        className="h-full w-full object-cover"
                      />
                    ) : member.role === "organization" ? (
                      <Building2 className="h-3.5 w-3.5 text-neutral-400" />
                    ) : (
                      <User className="h-3.5 w-3.5 text-neutral-400" />
                    )}
                  </div>

                  {/* মোবাইলে নাম উপরে ও পদবী নিচে, ডেস্কটপে পাশাপাশি */}
                  <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs sm:text-sm font-medium text-neutral-950 truncate group-hover:underline">
                        {member.name}
                      </span>

                      {member.isVerified && (
                        <ShieldCheck
                          aria-label="Verified"
                          className="h-3.5 w-3.5 text-emerald-600 shrink-0"
                        />
                      )}
                    </div>

                    <span className="text-[11px] text-neutral-500 sm:text-neutral-400 truncate">
                      <span className="hidden sm:inline">— </span>
                      {member.subtitle}
                    </span>
                  </div>
                </div>

                {/* ডানপাশ: রোল ব্যাজ + আইডি + অ্যারো */}
                <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 text-[10px] font-mono">
                  <span
                    className={`px-1.5 py-0.5 rounded-xs uppercase ${
                      member.role === "organization"
                        ? "bg-neutral-100 text-neutral-700"
                        : "bg-stone-100 text-stone-600"
                    }`}
                  >
                    {member.role === "organization" ? "ORG" : "IND"}
                  </span>

                  <span className="text-neutral-400 hidden md:inline">
                    {member.kagaz_id}
                  </span>

                  <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400 group-hover:text-neutral-950 transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* রেসপন্সিভ Load More বার */}
        {!loading && hasMore && (
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-neutral-500">
            <span>
              Showing {visibleMembers.length} of {filteredMembers.length}
            </span>
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1 border border-neutral-300 bg-white hover:border-neutral-950 px-4 py-2 sm:py-1.5 text-neutral-900 cursor-pointer rounded-xs transition-colors"
            >
              <span>Load More</span>
              <ChevronDown className="h-3 w-3" />
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
