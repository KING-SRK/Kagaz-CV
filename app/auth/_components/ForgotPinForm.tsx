// app/auth/_components/ForgotPinForm.tsx
"use client";

import { useEffect, useState } from "react";
import PinInput from "./PinInput";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import bcrypt from "bcryptjs";

interface ForgotPinFormProps {
  initialIdentifier?: string;
  onBack: () => void;
  onSuccess: (updatedIdentifier: string) => void;
}

interface TargetAccount {
  id: string;
  role: "individual" | "organization";
  email: string;
}

export default function ForgotPinForm({
  initialIdentifier = "",
  onBack,
  onSuccess,
}: ForgotPinFormProps) {
  const [step, setStep] = useState<"email" | "otp" | "new-pin">("email");
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [targets, setTargets] = useState<TargetAccount[]>([]);
  const [targetEmail, setTargetEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPin, setNewPin] = useState<string[]>(["", "", "", ""]);
  const [confirmPin, setConfirmPin] = useState<string[]>(["", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(
      () => setCooldown((prev) => (prev > 0 ? prev - 1 : 0)),
      1000,
    );
    return () => clearInterval(timer);
  }, [cooldown]);

  const sendOtp = async (email: string) => {
    const res = await fetch("/api/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to send OTP.");
    setCooldown(60);
  };

  const handleFindAndSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = identifier.trim();
    if (!query) return setError("Enter your SutraNet ID, email, or phone.");

    setLoading(true);
    setError("");
    try {
      const digits = query.replace(/\D/g, "");
      const phoneQuery =
        digits.length === 10
          ? `+91${digits}`
          : digits.length === 12 && digits.startsWith("91")
            ? `+${digits}`
            : query;

      const filter = `kagaz_id.ilike.${query},email.ilike.${query},phone.eq.${phoneQuery},phone.eq.${query}`;

      const [{ data: ind }, { data: org }] = await Promise.all([
        supabase.from("profiles").select("id, email").or(filter).maybeSingle(),
        supabase
          .from("company_profiles")
          .select("id, email")
          .or(filter)
          .maybeSingle(),
      ]);

      const found: TargetAccount[] = [];
      if (ind?.email)
        found.push({ id: ind.id, role: "individual", email: ind.email });
      if (org?.email)
        found.push({ id: org.id, role: "organization", email: org.email });

      if (found.length === 0) {
        setError("No account with a linked email was found.");
        return;
      }

      const cleanEmail = found[0].email.trim().toLowerCase();
      await sendOtp(cleanEmail);
      setTargets(found);
      setTargetEmail(cleanEmail);
      setOtp("");
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length !== 6) return setError("Enter the 6-digit code.");

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, otp: otp.trim() }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Invalid verification code.");
      setStep("new-pin");
    } catch {
      setError("Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.some((d) => d === "")) return setError("Enter a 4-digit PIN.");
    if (newPin.join("") !== confirmPin.join(""))
      return setError("PINs do not match.");

    setLoading(true);
    setError("");
    try {
      const pinHash = await bcrypt.hash(newPin.join(""), 10);
      await Promise.all(
        targets.map((t) =>
          supabase
            .from(t.role === "organization" ? "company_profiles" : "profiles")
            .update({ pin_hash: pinHash, is_verified: true })
            .eq("id", t.id),
        ),
      );
      onSuccess(identifier.trim() || targetEmail);
    } catch {
      setError("Failed to update PIN.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 text-[11px] font-mono uppercase text-neutral-400 hover:text-neutral-950 cursor-pointer"
      >
        <ArrowLeft className="h-3 w-3" /> Back to Login
      </button>

      {step === "email" && (
        <form onSubmit={handleFindAndSendOtp} className="space-y-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              <KeyRound className="h-3.5 w-3.5" /> Reset / Change PIN
            </span>
            <h2 className="text-xl font-serif text-neutral-950">
              Reset Security PIN.
            </h2>
            <p className="text-xs text-neutral-500">
              Verify your email via OTP to set a new 4-digit PIN.
            </p>
          </div>

          <input
            type="text"
            required
            value={identifier}
            onChange={(e) => {
              setError("");
              setIdentifier(e.target.value);
            }}
            placeholder="SutraNet ID, Email, or Phone"
            className="w-full border border-neutral-200 bg-neutral-50/50 px-3.5 py-2.5 text-sm font-mono outline-none focus:border-neutral-950 focus:bg-white rounded-xs"
          />

          {error && <p className="text-xs text-red-600 font-mono">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer rounded-xs"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <span>Send Reset OTP</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest text-emerald-600">
              <MailCheck className="h-3.5 w-3.5" /> Code Sent
            </span>
            <h2 className="text-xl font-serif text-neutral-950">
              Enter 6-Digit OTP.
            </h2>
            <p className="text-xs text-neutral-500 break-all">
              Sent to{" "}
              <span className="font-mono text-neutral-900">{targetEmail}</span>
            </p>
          </div>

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
            disabled={loading || otp.length !== 6}
            className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer rounded-xs"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <span>Verify &amp; Continue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={resending || cooldown > 0}
              onClick={async () => {
                setResending(true);
                setError("");
                try {
                  await sendOtp(targetEmail);
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Failed");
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
        </form>
      )}

      {step === "new-pin" && (
        <form onSubmit={handleSaveNewPin} className="space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-600">
              Verified
            </span>
            <h2 className="text-xl font-serif text-neutral-950">
              Set New 4-Digit PIN.
            </h2>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-neutral-600 mb-2 text-center">
              New PIN
            </label>
            <PinInput pin={newPin} setPin={setNewPin} />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-neutral-600 mb-2 text-center">
              Confirm New PIN
            </label>
            <PinInput pin={confirmPin} setPin={setConfirmPin} />
          </div>

          {error && (
            <p className="text-center text-xs text-red-600 font-mono">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer rounded-xs"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <span>Save New PIN</span>
                <CheckCircle2 className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
