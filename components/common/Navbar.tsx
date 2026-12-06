// components/Navbar.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  User,
  LogOut,
  Menu,
  X,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import Image from "next/image";
import { getActiveSession, clearUserSession } from "@/app/auth/_utils/session";

function formatCompactUsers(count: number): string {
  if (count < 1000) return count.toString();
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(count);
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [loadingAuth, setLoadingAuth] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [totalUsers, setTotalUsers] = useState<number | null>(null);

  // লগআউট কনফার্মেশন পপআপ স্টেট
  const [logoutModalOpen, setLogoutModalOpen] = useState<boolean>(false);
  const [loggingOut, setLoggingOut] = useState<boolean>(false);

  const [prevRoute, setPrevRoute] = useState<string>(pathname);

  if (pathname !== prevRoute) {
    setPrevRoute(pathname);
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  }

  // ০. প্ল্যাটফর্মের মোট ইউজার সংখ্যা আনা
  useEffect(() => {
    let isMounted = true;

    async function fetchPlatformUsers() {
      const { data, error } = await supabase.rpc("get_total_platform_users");
      if (isMounted && !error && data !== null) {
        setTotalUsers(Number(data));
      }
    }

    fetchPlatformUsers();

    return () => {
      isMounted = false;
    };
  }, []);

  // ১. ইউজার অথেন্টিকেশন ও ২৪ ঘণ্টার সেশন চেক
  useEffect(() => {
    function checkUserAuth() {
      const session = getActiveSession();
      setIsLoggedIn(Boolean(session));
      setLoadingAuth(false);
    }

    checkUserAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      const session = getActiveSession();
      setIsLoggedIn(Boolean(session));
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [pathname]);

  // মোবাইল মেনু বা লগআউট মোডাল খোলা থাকলে ব্যাকগ্রাউন্ড স্ক্রল লক করা
  useEffect(() => {
    if (mobileMenuOpen || logoutModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen, logoutModalOpen]);

  // ২. লগআউট পপআপ ওপেন করা
  const triggerLogoutPopup = () => {
    setMobileMenuOpen(false);
    setLogoutModalOpen(true);
  };

  // ৩. কনফার্ম করলে আসল লগআউট হ্যান্ডলার
  const confirmLogout = async () => {
    setLoggingOut(true);
    clearUserSession();
    localStorage.removeItem("pending_google_role");
    await supabase.auth.signOut();
    setLoggingOut(false);
    setLogoutModalOpen(false);
    setIsLoggedIn(false);
    router.replace("/auth");
  };

  const isActive = (path: string) => {
    if (path === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(path);
  };

  const isDashboardActive = pathname.startsWith("/dashboard");
  const isCommunityActive = pathname.startsWith("/community");

  const navLinks = [
    { name: "Home", href: "/", active: isActive("/") },
    {
      name: "Create CV",
      href: "/create-cv",
      active: isActive("/create-cv"),
    },
    {
      name: "Find Talent",
      href: "/find-talent",
      active: isActive("/find-talent"),
    },
    {
      name: "Find Enterprise",
      href: "/find-enterprise",
      active: isActive("/find-enterprise"),
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-neutral-200/70 bg-[#FDFCFB]/95 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-16 sm:h-20 w-full items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-6 lg:px-8">
          {/* SutraNet Logo + Live Community Directory Link */}
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
            <Link
              href="/"
              className="group flex items-center gap-1.5 sm:gap-2.5 shrink-0"
            >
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
              <span className="text-base sm:text-lg font-light tracking-tight text-neutral-950">
                Sutra<span className="font-serif italic font-normal">Net</span>
              </span>
            </Link>

            {totalUsers !== null && totalUsers > 0 && (
              <Link
                href="/community"
                title="Explore SutraNet Community & Verified Members"
                className={`inline-flex items-center gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1 border rounded-xs text-[10.5px] sm:text-[11px] font-mono whitespace-nowrap transition-colors ${
                  isCommunityActive
                    ? "bg-neutral-950 text-white border-neutral-950"
                    : "bg-neutral-100/90 hover:bg-neutral-200/80 border-neutral-200 hover:border-neutral-400 text-neutral-700"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span
                  className={`font-semibold ${
                    isCommunityActive ? "text-white" : "text-neutral-950"
                  }`}
                >
                  {formatCompactUsers(totalUsers)}
                </span>
                <span
                  className={
                    isCommunityActive ? "text-neutral-300" : "text-neutral-600"
                  }
                >
                  Users
                </span>
              </Link>
            )}
          </div>

          {/* 💻 ডেস্কটপ নেভিগেশন লিংকস */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-8 text-xs font-medium uppercase tracking-[0.18em]">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className={`relative py-1 transition-colors duration-200 whitespace-nowrap ${
                  link.active
                    ? "text-neutral-950 font-semibold"
                    : "text-neutral-500 hover:text-neutral-950"
                }`}
              >
                <span>{link.name}</span>
                {link.active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-neutral-950" />
                )}
              </Link>
            ))}
          </nav>

          {/* ডানদিকের অ্যাকশন বাটনস + মোবাইল/ট্যাবলেট হ্যামবার্গার মেনু */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {loadingAuth ? (
              <div className="h-8 sm:h-9 w-9 sm:w-24 bg-neutral-100 animate-pulse rounded-xs" />
            ) : isLoggedIn ? (
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <Link
                  href="/dashboard"
                  title="Your Account Dashboard"
                  aria-label="Account"
                  className={`group inline-flex items-center justify-center gap-1.5 sm:gap-2 p-2 sm:px-4 lg:px-5 sm:py-2.5 text-[11px] sm:text-xs font-medium uppercase tracking-[0.12em] sm:tracking-[0.15em] transition-all duration-300 rounded-xs whitespace-nowrap ${
                    isDashboardActive
                      ? "bg-white text-neutral-950 border-2 border-neutral-950 font-bold shadow-xs"
                      : "bg-neutral-950 text-white shadow-sm hover:bg-neutral-800 border border-transparent"
                  }`}
                >
                  {isDashboardActive ? (
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  ) : (
                    <User className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-neutral-300 shrink-0" />
                  )}
                  <span className="hidden sm:inline">Account</span>
                  <ArrowUpRight className="hidden sm:block h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>

                <button
                  type="button"
                  onClick={triggerLogoutPopup}
                  title="Logout"
                  className="hidden sm:inline-flex items-center gap-1.5 border border-neutral-300 bg-white px-3 lg:px-3.5 py-2 sm:py-2.5 text-xs font-mono uppercase tracking-wider text-neutral-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer rounded-xs whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                className="group inline-flex items-center gap-1.5 sm:gap-2 bg-neutral-950 px-2.5 sm:px-5 py-2 sm:py-2.5 text-[10.5px] sm:text-xs font-medium uppercase tracking-widest sm:tracking-[0.15em] text-white shadow-sm transition-all duration-300 hover:bg-neutral-800 rounded-xs whitespace-nowrap"
              >
                <span>Join</span>
                <span className="hidden sm:inline">/ Sign In</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center p-2 border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-100 rounded-xs cursor-pointer transition-colors"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* 📱 মোবাইল ও ট্যাবলেট ড্রপডাউন মেনু ড্রয়ার */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-neutral-200/80 bg-[#FDFCFB] px-4 sm:px-6 pt-3 pb-5 space-y-1.5 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200 max-h-[calc(100vh-4rem)] overflow-y-auto">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-3.5 py-3 rounded-xs text-xs font-mono uppercase tracking-[0.18em] transition-colors ${
                  link.active
                    ? "bg-neutral-950 text-white font-semibold"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
                }`}
              >
                <span>{link.name}</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60 shrink-0" />
              </Link>
            ))}

            <Link
              href="/community"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center justify-between px-3.5 py-3 rounded-xs text-xs font-mono uppercase tracking-[0.18em] transition-colors ${
                isCommunityActive
                  ? "bg-neutral-950 text-white font-semibold"
                  : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
              }`}
            >
              <span>Community Directory</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-60 shrink-0" />
            </Link>

            {isLoggedIn ? (
              <div className="pt-2.5 mt-2.5 border-t border-neutral-200/70 sm:hidden space-y-2">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 bg-neutral-950 text-white px-4 py-2.5 text-xs font-mono uppercase tracking-wider rounded-xs hover:bg-neutral-800 transition-colors"
                >
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <span>My Account Dashboard</span>
                </Link>

                <button
                  type="button"
                  onClick={triggerLogoutPopup}
                  className="w-full flex items-center justify-center gap-2 border border-red-200 bg-red-50/70 text-red-600 px-4 py-2.5 text-xs font-mono uppercase tracking-wider rounded-xs hover:bg-red-100 transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span>Logout from Account</span>
                </button>
              </div>
            ) : (
              <div className="pt-2.5 mt-2.5 border-t border-neutral-200/70">
                <Link
                  href="/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-1.5 bg-neutral-950 text-white px-4 py-2.5 text-xs font-mono uppercase tracking-wider rounded-xs hover:bg-neutral-800 transition-colors"
                >
                  <span>Join / Sign In</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* 🔐 LOGOUT CONFIRMATION POPUP MODAL */}
      {logoutModalOpen && (
        <div
          onClick={() => !loggingOut && setLogoutModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-neutral-300 w-full max-w-sm rounded-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 bg-neutral-50">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-950">
                  Confirm Sign Out
                </h3>
              </div>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutModalOpen(false)}
                className="p-1 text-neutral-500 hover:text-neutral-900 rounded-xs cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-2">
              <p className="text-sm font-serif font-bold text-neutral-950">
                Are you sure you want to log out?
              </p>
              <p className="text-xs text-neutral-600 leading-relaxed">
                You will be signed out of your current SutraNet session on this
                device. You can sign back in anytime using your credentials.
              </p>
            </div>

            <div className="px-4 py-3 border-t border-neutral-200 bg-neutral-50 flex items-center gap-2.5">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutModalOpen(false)}
                className="flex-1 px-4 py-2 text-xs font-mono uppercase border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100 rounded-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={confirmLogout}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-mono uppercase bg-red-600 text-white hover:bg-red-700 disabled:bg-red-400 rounded-xs transition-colors cursor-pointer"
              >
                {loggingOut ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Exiting...</span>
                  </>
                ) : (
                  <>
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Yes, Logout</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
