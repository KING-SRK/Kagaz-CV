// app/auth/_components/PinLoginForm.tsx
"use client";

import { useEffect, useState } from "react";
import PinInput from "./PinInput";
import GoogleAuthButton from "./GoogleAuthButton";
import ForgotPinForm from "./ForgotPinForm";
import {
  ArrowRight,
  Loader2,
  User,
  Building2,
  ArrowLeft,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Lock,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import bcrypt from "bcryptjs";
import { useRouter } from "next/navigation";
import { createUserSession } from "../_utils/session";

interface PinLoginFormProps {
  onGoToRegister: () => void;
}

interface MatchedWorkspace {
  id: string;
  kagaz_id: string;
  role: "individual" | "organization";
  displayName: string;
  email: string;
  is_verified: boolean;
}

const TRUSTED_STORAGE_KEY = "sutranet_trusted_accounts";
const LOCK_STORAGE_KEY = "sutranet_pin_lock_state";
const MAX_PIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // ১৫ মিনিট

function maskEmail(email: string): string {
  if (!email.includes("@")) return email;
  const [local, domain] = email.split("@");
  if (local.length <= 2) return `${local[0] || "*"}***@${domain}`;
  return `${local.slice(0, 2)}****@${domain}`;
}

function isDeviceTrustedForAccount(accountId: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(TRUSTED_STORAGE_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    return Array.isArray(list) && list.includes(accountId);
  } catch {
    return false;
  }
}

function markDeviceTrustedForAccount(accountId: string) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(TRUSTED_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    if (!list.includes(accountId)) {
      list.push(accountId);
      localStorage.setItem(TRUSTED_STORAGE_KEY, JSON.stringify(list));
    }
  } catch {
    // ignore storage errors
  }
}

export default function PinLoginForm({ onGoToRegister }: PinLoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState<string[]>(["", "", "", ""]);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);

  const [matchedAccounts, setMatchedAccounts] = useState<MatchedWorkspace[]>(
    [],
  );
  const [pendingAccount, setPendingAccount] = useState<MatchedWorkspace | null>(
    null,
  );
  const [otp, setOtp] = useState("");
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Prerender-এর সময় Date.now() এড়াতে স্টেট শুরুতে ডিফল্ট মান রাখা হয়েছে
  const [lockState, setLockState] = useState<{
    attempts: number;
    lockUntil: number;
  }>({ attempts: 0, lockUntil: 0 });
  const [lockRemainingSec, setLockRemainingSec] = useState(0);

  // ক্লায়েন্ট মাউন্ট হলে localStorage থেকে লক স্টেট ও বাকি সময় পড়া হচ্ছে
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCK_STORAGE_KEY);
      if (!raw) return;

      const parsed = JSON.parse(raw) as { attempts: number; lockUntil: number };
      const currentTime = Date.now();

      if (parsed.lockUntil && parsed.lockUntil > currentTime) {
        const timer = setTimeout(() => {
          setLockState({
            attempts: parsed.attempts || MAX_PIN_ATTEMPTS,
            lockUntil: parsed.lockUntil,
          });
          setLockRemainingSec(
            Math.ceil((parsed.lockUntil - Date.now()) / 1000),
          );
        }, 0);
        return () => clearTimeout(timer);
      }

      localStorage.removeItem(LOCK_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  // লক চালু থাকলে প্রতি ১ সেকেন্ডে কাউন্টডাউন আপডেট করা
  useEffect(() => {
    if (!lockState.lockUntil) return;

    const interval = setInterval(() => {
      const diff = Math.ceil((lockState.lockUntil - Date.now()) / 1000);
      if (diff <= 0) {
        setLockRemainingSec(0);
        setLockState({ attempts: 0, lockUntil: 0 });
        localStorage.removeItem(LOCK_STORAGE_KEY);
        clearInterval(interval);
      } else {
        setLockRemainingSec(diff);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lockState.lockUntil]);

  // OTP রিসেন্ড কুলডাউন টাইমার
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(
      () => setCooldown((prev) => (prev > 0 ? prev - 1 : 0)),
      1000,
    );
    return () => clearInterval(timer);
  }, [cooldown]);

  const recordFailedAttempt = () => {
    const nextAttempts = lockState.attempts + 1;

    if (nextAttempts >= MAX_PIN_ATTEMPTS) {
      const until = Date.now() + LOCK_DURATION_MS;
      const nextState = { attempts: nextAttempts, lockUntil: until };
      setLockState(nextState);
      setLockRemainingSec(Math.ceil(LOCK_DURATION_MS / 1000));
      localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(nextState));
      setError("Too many incorrect PIN attempts. Login locked for 15 minutes.");
    } else {
      const left = MAX_PIN_ATTEMPTS - nextAttempts;
      const nextState = { attempts: nextAttempts, lockUntil: 0 };
      setLockState(nextState);
      setLockRemainingSec(0);
      localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(nextState));
      setError(
        `Incorrect PIN. ${left} attempt${left > 1 ? "s" : ""} remaining before 15-minute lock.`,
      );
    }
  };

  const clearFailedAttempts = () => {
    setLockState({ attempts: 0, lockUntil: 0 });
    setLockRemainingSec(0);
    localStorage.removeItem(LOCK_STORAGE_KEY);
  };

  const enterWorkspace = async (acc: MatchedWorkspace) => {
    clearFailedAttempts();
    markDeviceTrustedForAccount(acc.id);

    if (!acc.is_verified) {
      const table =
        acc.role === "organization" ? "company_profiles" : "profiles";
      await supabase.from(table).update({ is_verified: true }).eq("id", acc.id);
    }

    createUserSession(acc.id, acc.kagaz_id, acc.role);

    router.push(
      acc.role === "organization"
        ? "/dashboard/organization"
        : "/dashboard/individual",
    );
  };

  const proceedWithMatchedAccount = async (acc: MatchedWorkspace) => {
    if (isDeviceTrustedForAccount(acc.id)) {
      await enterWorkspace(acc);
      return;
    }

    if (!acc.email) {
      setError("No email address linked to this account for verification.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: acc.email.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send verification OTP.");
        return;
      }

      clearFailedAttempts();
      setCooldown(60);
      setOtp("");
      setPendingAccount(acc);
    } catch {
      setError("Unable to send OTP right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockRemainingSec > 0) return;

    const query = identifier.trim();
    const rawPin = pin.join("");

    if (!query) return setError("Please provide SutraNet ID, email, or phone.");
    if (pin.some((d) => d === "")) return setError("Please enter 4-digit PIN.");

    setLoading(true);
    setError("");
    setSuccessMsg("");

    try {
      const digits = query.replace(/\D/g, "");
      const phoneQuery =
        digits.length === 10
          ? `+91${digits}`
          : digits.length === 12 && digits.startsWith("91")
            ? `+${digits}`
            : query;

      const orFilter = `kagaz_id.ilike.${query},email.ilike.${query},phone.eq.${phoneQuery},phone.eq.${query}`;

      const [{ data: ind }, { data: org }] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, kagaz_id, full_name, email, pin_hash, is_verified")
          .or(orFilter)
          .maybeSingle(),
        supabase
          .from("company_profiles")
          .select("id, kagaz_id, company_name, email, pin_hash, is_verified")
          .or(orFilter)
          .maybeSingle(),
      ]);

      if (!ind && !org) {
        setError("Account not found with this identifier.");
        return;
      }

      const validMatches: MatchedWorkspace[] = [];
      let googleOnly = false;

      if (ind) {
        if (!ind.pin_hash) googleOnly = true;
        else if (await bcrypt.compare(rawPin, ind.pin_hash)) {
          validMatches.push({
            id: ind.id,
            kagaz_id: ind.kagaz_id,
            role: "individual",
            displayName: ind.full_name || "Individual Workspace",
            email: ind.email || "",
            is_verified: Boolean(ind.is_verified),
          });
        }
      }

      if (org) {
        if (!org.pin_hash) googleOnly = true;
        else if (await bcrypt.compare(rawPin, org.pin_hash)) {
          validMatches.push({
            id: org.id,
            kagaz_id: org.kagaz_id,
            role: "organization",
            displayName: org.company_name || "Organization Workspace",
            email: org.email || "",
            is_verified: Boolean(org.is_verified),
          });
        }
      }

      if (validMatches.length > 1) {
        clearFailedAttempts();
        setMatchedAccounts(validMatches);
        return;
      }

      if (validMatches.length === 1) {
        await proceedWithMatchedAccount(validMatches[0]);
        return;
      }

      if (googleOnly) {
        setError(
          "This account uses Google Sign-In. Please continue with Google.",
        );
      } else {
        recordFailedAttempt();
      }
    } catch {
      setError("Failed to verify credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAccount || otp.trim().length !== 6) return;

    setVerifyingOtp(true);
    setError("");
    try {
      const res = await fetch("/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: pendingAccount.email.trim().toLowerCase(),
          otp: otp.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        setVerifyingOtp(false);
        return;
      }
      await enterWorkspace(pendingAccount);
    } catch {
      setError("Verification failed.");
      setVerifyingOtp(false);
    }
  };

  const formatLockTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // ==================== FORGOT / CHANGE PIN VIEW ====================
  if (forgotMode) {
    return (
      <ForgotPinForm
        initialIdentifier={identifier}
        onBack={() => {
          setForgotMode(false);
          setError("");
        }}
        onSuccess={(updatedId) => {
          clearFailedAttempts();
          setIdentifier(updatedId);
          setPin(["", "", "", ""]);
          setForgotMode(false);
          setSuccessMsg("PIN updated successfully! Log in with your new PIN.");
        }}
      />
    );
  }

  // ==================== NEW DEVICE OTP VERIFICATION VIEW ====================
  if (pendingAccount) {
    return (
      <div className="w-full space-y-5">
        <button
          type="button"
          onClick={() => {
            setPendingAccount(null);
            setOtp("");
            setError("");
          }}
          className="inline-flex items-center gap-1 text-[11px] font-mono uppercase text-neutral-400 hover:text-neutral-950 cursor-pointer"
        >
          <ArrowLeft className="h-3 w-3" /> Back to Login
        </button>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-emerald-600 text-[10px] font-mono uppercase tracking-widest">
            <MailCheck className="h-3.5 w-3.5" />
            <span>New Device Verification</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-serif text-neutral-950">
            Verify This Device.
          </h2>
          <p className="text-xs text-neutral-500 leading-relaxed">
            First-time sign-in on this browser. Enter the 6-digit code sent to{" "}
            <span className="font-mono text-neutral-900 font-medium">
              {maskEmail(pendingAccount.email)}
            </span>
            .
          </p>
        </div>

        <form onSubmit={handleVerifyLoginOtp} className="space-y-4">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            value={otp}
            onChange={(e) => {
              setError("");
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
            }}
            placeholder="000000"
            className="w-full border border-neutral-300 bg-neutral-50/50 px-4 py-3 text-center text-xl font-mono font-bold tracking-[0.4em] outline-none focus:border-neutral-950 focus:bg-white rounded-xs"
          />

          {error && (
            <p className="text-center text-xs text-red-600 font-mono">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={verifyingOtp || otp.length !== 6}
            className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer rounded-xs"
          >
            {verifyingOtp ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <span>Verify &amp; Trust Device</span>
                <ShieldCheck className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </form>

        <div className="flex items-center justify-between pt-1 text-xs">
          <span className="text-neutral-500">Didn&apos;t receive it?</span>
          <button
            type="button"
            disabled={resending || cooldown > 0}
            onClick={async () => {
              setResending(true);
              setError("");
              try {
                await proceedWithMatchedAccount(pendingAccount);
              } finally {
                setResending(false);
              }
            }}
            className="inline-flex items-center gap-1 font-mono text-[11px] uppercase text-neutral-900 hover:underline disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`h-3 w-3 ${resending ? "animate-spin" : ""}`}
            />
            <span>
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
            </span>
          </button>
        </div>
      </div>
    );
  }

  // ==================== WORKSPACE SWITCHER VIEW ====================
  if (matchedAccounts.length > 1) {
    return (
      <div className="w-full space-y-5">
        <button
          type="button"
          onClick={() => setMatchedAccounts([])}
          className="inline-flex items-center gap-1 text-[11px] font-mono uppercase text-neutral-400 hover:text-neutral-950 cursor-pointer"
        >
          <ArrowLeft className="h-3 w-3" /> Back
        </button>

        <h2 className="text-xl font-serif text-neutral-950">
          Select Workspace.
        </h2>

        <div className="space-y-3">
          {matchedAccounts.map((acc) => (
            <button
              key={acc.id}
              type="button"
              disabled={loading}
              onClick={() => proceedWithMatchedAccount(acc)}
              className="w-full border border-neutral-200 hover:border-neutral-950 p-4 flex items-center justify-between text-left cursor-pointer rounded-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 border border-neutral-200 flex items-center justify-center shrink-0">
                  {acc.role === "organization" ? (
                    <Building2 className="h-4 w-4" />
                  ) : (
                    <User className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-neutral-950 truncate">
                    {acc.displayName}
                  </p>
                  <p className="text-[11px] font-mono text-neutral-500 uppercase">
                    {acc.role} • {acc.kagaz_id}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-neutral-400 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ==================== MAIN LOGIN VIEW ====================
  return (
    <div className="w-full space-y-5">
      <div className="space-y-1">
        <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">
          Quick Access
        </span>
        <h2 className="text-xl sm:text-2xl font-serif text-neutral-950">
          Unlock Workspace.
        </h2>
      </div>

      {successMsg && (
        <p className="text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xs">
          {successMsg}
        </p>
      )}

      {lockRemainingSec > 0 && (
        <div className="flex items-center gap-2 text-[11px] font-mono text-red-700 bg-red-50 border border-red-200 px-3 py-2.5 rounded-xs">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>
            Locked due to 5 failed attempts. Try again in{" "}
            <strong>{formatLockTime(lockRemainingSec)}</strong>.
          </span>
        </div>
      )}

      <form className="space-y-4" onSubmit={handleLogin}>
        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-1.5">
            SutraNet ID / Email / Phone
          </label>
          <input
            type="text"
            required
            disabled={lockRemainingSec > 0}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="e.g. SN-96353-70085 or 9876543210"
            className="w-full border border-neutral-200 bg-neutral-50/50 px-3.5 py-2.5 text-sm font-mono outline-none focus:border-neutral-950 focus:bg-white rounded-xs disabled:opacity-60"
          />
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-2 text-center">
            Security PIN
          </label>
          <PinInput pin={pin} setPin={setPin} />
          <div className="text-center mt-2">
            <button
              type="button"
              onClick={() => {
                setError("");
                setSuccessMsg("");
                setForgotMode(true);
              }}
              className="text-[11px] font-mono text-neutral-500 hover:text-neutral-950 underline cursor-pointer"
            >
              Forgot / Change PIN?
            </button>
          </div>
        </div>

        {error && lockRemainingSec === 0 && (
          <p className="text-center text-xs text-red-600 font-mono">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading || lockRemainingSec > 0}
          className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer rounded-xs"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <>
              <span>Unlock &amp; Enter</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>

      <div className="relative flex items-center py-0.5">
        <div className="grow border-t border-neutral-200" />
        <span className="shrink mx-3 text-[10px] font-mono uppercase tracking-widest text-neutral-400">
          Or
        </span>
        <div className="grow border-t border-neutral-200" />
      </div>

      <GoogleAuthButton label="Sign in with Google" />

      <div className="text-center pt-1">
        <button
          type="button"
          onClick={onGoToRegister}
          className="text-xs text-neutral-500 hover:text-neutral-950 cursor-pointer"
        >
          New user?{" "}
          <span className="underline font-medium">Create SutraNet ID</span>
        </button>
      </div>
    </div>
  );
}
