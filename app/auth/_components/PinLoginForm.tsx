// app/auth/_components/PinLoginForm.tsx
"use client";

import { useEffect, useState } from "react";
import PinInput from "./PinInput";
import GoogleAuthButton from "./GoogleAuthButton";
import {
  ArrowRight,
  Loader2,
  User,
  Building2,
  ArrowLeft,
  MailCheck,
  RefreshCw,
  KeyRound,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import bcrypt from "bcryptjs";
import { useRouter } from "next/navigation";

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

function maskEmail(email: string): string {
  if (!email.includes("@")) return email;
  const [local, domain] = email.split("@");
  if (local.length <= 2) return `${local[0] || "*"}***@${domain}`;
  return `${local.slice(0, 2)}****@${domain}`;
}

export default function PinLoginForm({ onGoToRegister }: PinLoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState<string[]>(["", "", "", ""]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

  // ==================== FORGOT PIN STATES ====================
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState<"email" | "otp" | "new-pin">(
    "email",
  );
  const [resetIdentifier, setResetIdentifier] = useState("");
  const [resetTargets, setResetTargets] = useState<MatchedWorkspace[]>([]);
  const [resetEmail, setResetEmail] = useState("");
  const [newPin, setNewPin] = useState<string[]>(["", "", "", ""]);
  const [confirmNewPin, setConfirmNewPin] = useState<string[]>([
    "",
    "",
    "",
    "",
  ]);
  const [resetSuccessMsg, setResetSuccessMsg] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const sendOtpToAccount = async (acc: MatchedWorkspace) => {
    if (!acc.email) {
      setError("No email address linked to this account for OTP verification.");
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
        setError(data.error || "Failed to send OTP email.");
        setLoading(false);
        return;
      }

      setCooldown(60);
      setOtp("");
      setPendingAccount(acc);
    } catch {
      setError("Unable to send OTP right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const completeLoginAfterOtp = async (acc: MatchedWorkspace) => {
    if (!acc.is_verified) {
      const tableName =
        acc.role === "organization" ? "company_profiles" : "profiles";
      await supabase
        .from(tableName)
        .update({ is_verified: true })
        .eq("id", acc.id);
    }

    localStorage.setItem("kagaz_active_id", acc.id);
    localStorage.setItem("kagaz_card_id", acc.kagaz_id);
    localStorage.setItem("kagaz_role", acc.role);

    router.push(
      acc.role === "organization"
        ? "/dashboard/organization"
        : "/dashboard/individual",
    );
  };

  const findAccountsByQuery = async (rawQuery: string) => {
    const query = rawQuery.trim();
    const cleanDigits = query.replace(/\D/g, "");

    let phoneQuery = query;
    if (cleanDigits.length === 10) {
      phoneQuery = `+91${cleanDigits}`;
    } else if (cleanDigits.length === 12 && cleanDigits.startsWith("91")) {
      phoneQuery = `+${cleanDigits}`;
    }

    const orFilter = `kagaz_id.ilike.${query},email.ilike.${query},phone.eq.${phoneQuery},phone.eq.${query}`;

    const [{ data: indProfile }, { data: orgProfile }] = await Promise.all([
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

    return { indProfile, orgProfile };
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = identifier.trim();
    const rawPin = pin.join("");

    if (!query) {
      setError("Please provide SutraNet ID, email, or phone.");
      return;
    }
    if (pin.some((d) => d === "")) {
      setError("Please enter complete 4-digit PIN.");
      return;
    }

    setLoading(true);
    setError("");
    setResetSuccessMsg("");

    try {
      const { indProfile, orgProfile } = await findAccountsByQuery(query);

      if (!indProfile && !orgProfile) {
        setError("Account not found with this identifier.");
        setLoading(false);
        return;
      }

      const validMatches: MatchedWorkspace[] = [];
      let hasGoogleOnlyAccount = false;

      if (indProfile) {
        if (!indProfile.pin_hash) {
          hasGoogleOnlyAccount = true;
        } else if (await bcrypt.compare(rawPin, indProfile.pin_hash)) {
          validMatches.push({
            id: indProfile.id,
            kagaz_id: indProfile.kagaz_id,
            role: "individual",
            displayName: indProfile.full_name || "Individual Workspace",
            email: indProfile.email || "",
            is_verified: Boolean(indProfile.is_verified),
          });
        }
      }

      if (orgProfile) {
        if (!orgProfile.pin_hash) {
          hasGoogleOnlyAccount = true;
        } else if (await bcrypt.compare(rawPin, orgProfile.pin_hash)) {
          validMatches.push({
            id: orgProfile.id,
            kagaz_id: orgProfile.kagaz_id,
            role: "organization",
            displayName: orgProfile.company_name || "Organization Workspace",
            email: orgProfile.email || "",
            is_verified: Boolean(orgProfile.is_verified),
          });
        }
      }

      if (validMatches.length > 1) {
        setMatchedAccounts(validMatches);
        setLoading(false);
        return;
      }

      if (validMatches.length === 1) {
        await sendOtpToAccount(validMatches[0]);
        return;
      }

      if (hasGoogleOnlyAccount) {
        setError(
          "This account uses Google Sign-In. Please continue with Google.",
        );
      } else {
        setError("Incorrect PIN. Please try again.");
      }
    } catch (err) {
      console.error("DEBUG ERROR DETAILS:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to verify credentials. Check console for details.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAccount) return;

    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setVerifyingOtp(true);
    setError("");

    try {
      const res = await fetch("/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: pendingAccount.email.trim().toLowerCase(),
          otp: cleanOtp,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        setVerifyingOtp(false);
        return;
      }

      await completeLoginAfterOtp(pendingAccount);
    } catch {
      setError("Verification failed. Please try again.");
      setVerifyingOtp(false);
    }
  };

  const handleResendLoginOtp = async (targetEmail: string) => {
    if (!targetEmail || cooldown > 0) return;
    setResending(true);
    setError("");
    try {
      const res = await fetch("/api/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: targetEmail.trim().toLowerCase(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to resend code.");
      } else {
        setCooldown(60);
      }
    } catch {
      setError("Failed to resend code.");
    } finally {
      setResending(false);
    }
  };

  // ==================== FORGOT PIN HANDLERS ====================
  const openForgotPin = () => {
    setError("");
    setResetSuccessMsg("");
    setResetIdentifier(identifier.trim());
    setResetTargets([]);
    setOtp("");
    setNewPin(["", "", "", ""]);
    setConfirmNewPin(["", "", "", ""]);
    setForgotStep("email");
    setForgotMode(true);
  };

  const exitForgotPin = () => {
    setForgotMode(false);
    setError("");
    setOtp("");
  };

  const handleSendResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = resetIdentifier.trim();
    if (!query) {
      setError("Please enter your registered Email, SutraNet ID, or Phone.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { indProfile, orgProfile } = await findAccountsByQuery(query);

      if (!indProfile && !orgProfile) {
        setError("No account found with this identifier.");
        setLoading(false);
        return;
      }

      const targets: MatchedWorkspace[] = [];
      if (indProfile && indProfile.email) {
        targets.push({
          id: indProfile.id,
          kagaz_id: indProfile.kagaz_id,
          role: "individual",
          displayName: indProfile.full_name || "Individual Workspace",
          email: indProfile.email,
          is_verified: Boolean(indProfile.is_verified),
        });
      }
      if (orgProfile && orgProfile.email) {
        targets.push({
          id: orgProfile.id,
          kagaz_id: orgProfile.kagaz_id,
          role: "organization",
          displayName: orgProfile.company_name || "Organization Workspace",
          email: orgProfile.email,
          is_verified: Boolean(orgProfile.is_verified),
        });
      }

      if (targets.length === 0) {
        setError("No email address linked to this account.");
        setLoading(false);
        return;
      }

      const targetEmail = targets[0].email.trim().toLowerCase();

      const res = await fetch("/api/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to send reset OTP.");
        setLoading(false);
        return;
      }

      setResetTargets(targets);
      setResetEmail(targetEmail);
      setCooldown(60);
      setOtp("");
      setForgotStep("otp");
    } catch {
      setError("Unable to send reset code right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setVerifyingOtp(true);
    setError("");

    try {
      const res = await fetch("/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail, otp: cleanOtp }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        setVerifyingOtp(false);
        return;
      }

      setForgotStep("new-pin");
    } catch {
      setError("Verification failed. Please try again.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawNew = newPin.join("");
    const rawConfirm = confirmNewPin.join("");

    if (newPin.some((d) => d === "")) {
      setError("Please enter a complete 4-digit new PIN.");
      return;
    }
    if (rawNew !== rawConfirm) {
      setError("PINs do not match. Please try again.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const salt = await bcrypt.genSalt(10);
      const pinHash = await bcrypt.hash(rawNew, salt);

      // একই ইমেইলে যে কয়টি ওয়ার্কস্পেস ম্যাচ করেছে সবগুলোতে নতুন PIN ও is_verified আপডেট হবে
      await Promise.all(
        resetTargets.map((target) => {
          const tableName =
            target.role === "organization" ? "company_profiles" : "profiles";
          return supabase
            .from(tableName)
            .update({ pin_hash: pinHash, is_verified: true })
            .eq("id", target.id);
        }),
      );

      setIdentifier(resetIdentifier || resetEmail);
      setPin(["", "", "", ""]);
      setForgotMode(false);
      setResetSuccessMsg("PIN updated successfully! Log in with your new PIN.");
    } catch {
      setError("Failed to update PIN. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ==================== FORGOT PIN UI FLOW ====================
  if (forgotMode) {
    return (
      <div className="w-full space-y-5">
        <button
          type="button"
          onClick={exitForgotPin}
          className="inline-flex items-center gap-1 text-[11px] font-mono uppercase text-neutral-400 hover:text-neutral-950 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3 w-3" /> Back to Login
        </button>

        {forgotStep === "email" && (
          <>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-neutral-500 text-[10px] font-mono uppercase tracking-widest">
                <KeyRound className="h-3.5 w-3.5" />
                <span>Reset Security PIN</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-serif text-neutral-950">
                Forgot your PIN?
              </h2>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Enter your SutraNet ID, email, or phone number. We will send a
                6-digit OTP to your registered email.
              </p>
            </div>

            <form onSubmit={handleSendResetOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-1.5">
                  SutraNet ID / Email / Phone
                </label>
                <input
                  type="text"
                  required
                  value={resetIdentifier}
                  onChange={(e) => {
                    setError("");
                    setResetIdentifier(e.target.value);
                  }}
                  placeholder="e.g. SN-96353-70085 or email"
                  className="w-full border border-neutral-200 bg-neutral-50/50 px-3.5 sm:px-4 py-2.5 text-sm font-mono outline-none focus:border-neutral-950 focus:bg-white rounded-xs"
                />
              </div>

              {error && (
                <p className="text-xs text-red-600 font-mono">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 transition-colors disabled:opacity-60 cursor-pointer rounded-xs"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Sending Reset OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </form>
          </>
        )}

        {forgotStep === "otp" && (
          <>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-emerald-600 text-[10px] font-mono uppercase tracking-widest">
                <MailCheck className="h-3.5 w-3.5" />
                <span>Verify Identity</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-serif text-neutral-950">
                Enter Reset OTP.
              </h2>
              <p className="text-xs text-neutral-500 leading-relaxed">
                We sent a 6-digit code to{" "}
                <span className="font-mono text-neutral-900 font-medium">
                  {maskEmail(resetEmail)}
                </span>
                .
              </p>
            </div>

            <form onSubmit={handleVerifyResetOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-1.5">
                  6-Digit OTP Code
                </label>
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
                  className="w-full border border-neutral-300 bg-neutral-50/50 px-4 py-3 text-center text-xl font-mono font-bold tracking-[0.4em] text-neutral-950 outline-none focus:border-neutral-950 focus:bg-white rounded-xs"
                />
              </div>

              {error && (
                <p className="text-center text-xs text-red-600 font-mono">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={verifyingOtp || otp.length !== 6}
                className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 transition-colors disabled:opacity-60 cursor-pointer rounded-xs"
              >
                {verifyingOtp ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>Verify &amp; Create New PIN</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </form>

            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-neutral-500">
                Didn&apos;t receive the code?
              </span>
              <button
                type="button"
                disabled={resending || cooldown > 0}
                onClick={() => handleResendLoginOtp(resetEmail)}
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase text-neutral-900 hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
              >
                <RefreshCw
                  className={`h-3 w-3 ${resending ? "animate-spin" : ""}`}
                />
                <span>
                  {resending
                    ? "Sending..."
                    : cooldown > 0
                      ? `Resend in ${cooldown}s`
                      : "Resend OTP"}
                </span>
              </button>
            </div>
          </>
        )}

        {forgotStep === "new-pin" && (
          <>
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-600">
                Identity Confirmed
              </span>
              <h2 className="text-xl sm:text-2xl font-serif text-neutral-950">
                Set New 4-Digit PIN.
              </h2>
              <p className="text-xs text-neutral-500">
                Choose a new 4-digit security PIN for your SutraNet account.
              </p>
            </div>

            <form onSubmit={handleSaveNewPin} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-2 text-center">
                  New PIN
                </label>
                <PinInput pin={newPin} setPin={setNewPin} />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-2 text-center">
                  Confirm New PIN
                </label>
                <PinInput pin={confirmNewPin} setPin={setConfirmNewPin} />
              </div>

              {error && (
                <p className="text-center text-xs text-red-600 font-mono">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 transition-colors disabled:opacity-60 cursor-pointer rounded-xs"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Updating PIN...</span>
                  </>
                ) : (
                  <>
                    <span>Save New PIN</span>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </form>
          </>
        )}
      </div>
    );
  }

  // ==================== STEP: VERIFY LOGIN EMAIL OTP ====================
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
          className="inline-flex items-center gap-1 text-[11px] font-mono uppercase text-neutral-400 hover:text-neutral-950 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3 w-3" /> Back to Login
        </button>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-emerald-600 text-[10px] font-mono uppercase tracking-widest">
            <MailCheck className="h-3.5 w-3.5" />
            <span>2-Step Email Verification</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-serif text-neutral-950">
            Verify Your Email.
          </h2>
          <p className="text-xs text-neutral-500 leading-relaxed">
            Enter the 6-digit code sent to{" "}
            <span className="font-mono text-neutral-900 font-medium">
              {maskEmail(pendingAccount.email)}
            </span>{" "}
            to unlock{" "}
            <span className="font-medium text-neutral-800">
              {pendingAccount.displayName}
            </span>
            .
          </p>
        </div>

        <form onSubmit={handleVerifyLoginOtp} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-1.5">
              6-Digit OTP Code
            </label>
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
              className="w-full border border-neutral-300 bg-neutral-50/50 px-4 py-3 text-center text-xl font-mono font-bold tracking-[0.4em] text-neutral-950 outline-none focus:border-neutral-950 focus:bg-white rounded-xs"
            />
          </div>

          {error && (
            <p className="text-center text-xs text-red-600 font-mono">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={verifyingOtp || otp.length !== 6}
            className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 transition-colors disabled:opacity-60 cursor-pointer rounded-xs"
          >
            {verifyingOtp ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Verifying &amp; Unlocking...</span>
              </>
            ) : (
              <>
                <span>Verify &amp; Enter Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </form>

        <div className="flex items-center justify-between pt-1 text-xs">
          <span className="text-neutral-500">
            Didn&apos;t receive the code?
          </span>
          <button
            type="button"
            disabled={resending || cooldown > 0}
            onClick={() => handleResendLoginOtp(pendingAccount.email)}
            className="inline-flex items-center gap-1 font-mono text-[11px] uppercase text-neutral-900 hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
          >
            <RefreshCw
              className={`h-3 w-3 ${resending ? "animate-spin" : ""}`}
            />
            <span>
              {resending
                ? "Sending..."
                : cooldown > 0
                  ? `Resend in ${cooldown}s`
                  : "Resend OTP"}
            </span>
          </button>
        </div>
      </div>
    );
  }

  // ==================== STEP: WORKSPACE SWITCHER ====================
  if (matchedAccounts.length > 1) {
    return (
      <div className="w-full space-y-5">
        <button
          type="button"
          onClick={() => setMatchedAccounts([])}
          className="inline-flex items-center gap-1 text-[11px] font-mono uppercase text-neutral-400 hover:text-neutral-950 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3 w-3" /> Back
        </button>

        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-600">
            Multiple Workspaces Found
          </span>
          <h2 className="text-xl sm:text-2xl font-serif text-neutral-950">
            Select Workspace.
          </h2>
          <p className="text-xs text-neutral-500">
            Choose which workspace you want to verify and unlock.
          </p>
        </div>

        <div className="space-y-3">
          {matchedAccounts.map((acc) => (
            <button
              key={acc.id}
              type="button"
              disabled={loading}
              onClick={() => sendOtpToAccount(acc)}
              className="w-full border border-neutral-200 hover:border-neutral-950 p-4 flex items-center justify-between text-left transition-colors cursor-pointer rounded-xs disabled:opacity-60"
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

  // ==================== STEP: IDENTIFIER + PIN INPUT ====================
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

      {resetSuccessMsg && (
        <p className="text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xs">
          {resetSuccessMsg}
        </p>
      )}

      <form className="space-y-4" onSubmit={handleLogin}>
        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-1.5">
            SutraNet ID / Email / Phone
          </label>
          <input
            type="text"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="e.g. SN-96353-70085 or 9876543210"
            className="w-full border border-neutral-200 bg-neutral-50/50 px-3.5 sm:px-4 py-2.5 text-sm font-mono outline-none focus:border-neutral-950 focus:bg-white rounded-xs"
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
              onClick={openForgotPin}
              className="text-[11px] font-mono text-neutral-500 hover:text-neutral-950 underline transition-colors cursor-pointer"
            >
              Forgot PIN?
            </button>
          </div>
        </div>

        {error && (
          <p className="text-center text-xs text-red-600 font-mono">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 transition-colors disabled:opacity-60 cursor-pointer rounded-xs"
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Sending Verification Code...</span>
            </>
          ) : (
            <>
              <span>Continue with Email OTP</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>

      {/* ডিভাইডার এবং Google Sign-In বাটন */}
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
          className="text-xs text-neutral-500 hover:text-neutral-950 transition-colors cursor-pointer"
        >
          New user?{" "}
          <span className="underline font-medium">Create SutraNet ID</span>
        </button>
      </div>
    </div>
  );
}
