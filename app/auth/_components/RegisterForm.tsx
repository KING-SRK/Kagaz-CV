// app/auth/_components/RegisterForm.tsx
"use client";

import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { Dispatch, SetStateAction, useEffect, useState } from "react";
import GoogleAuthButton from "./GoogleAuthButton";
import { supabase } from "@/lib/supabaseClient";

interface RegisterFormProps {
  role: "individual" | "organization";
  onBack: () => void;
  onProceedToPin: () => void;
  formData: { name: string; email: string; phonenumber: string };
  setFormData: Dispatch<
    SetStateAction<{ name: string; email: string; phonenumber: string }>
  >;
}

export default function RegisterForm({
  role,
  onBack,
  onProceedToPin,
  formData,
  setFormData,
}: RegisterFormProps) {
  const [step, setStep] = useState<"details" | "verify-otp">("details");
  const [otp, setOtp] = useState("");
  const [checking, setChecking] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const sendOtpToEmail = async (email: string) => {
    const res = await fetch("/api/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to send verification code.");
    }
    setCooldown(60); // ১ মিনিট বিরতি শুরু
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanEmail = formData.email.trim().toLowerCase();
    const cleanPhone = formData.phonenumber.trim();

    if (!cleanEmail) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!agreedToTerms) {
      setTermsError(true);
      return;
    }
    setTermsError(false);

    setChecking(true);
    try {
      const tableName =
        role === "organization" ? "company_profiles" : "profiles";

      // ১. একই রোলে ইমেইল আগে থেকে আছে কি না চেক করা
      const { data: existingEmail } = await supabase
        .from(tableName)
        .select("id")
        .ilike("email", cleanEmail)
        .maybeSingle();

      if (existingEmail) {
        setError(
          `An ${role} account already exists with this email. Please log in instead.`,
        );
        setChecking(false);
        return;
      }

      // ২. একই রোলে ফোন নম্বর আগে থেকে আছে কি না চেক করা
      if (cleanPhone) {
        const { data: existingPhone } = await supabase
          .from(tableName)
          .select("id")
          .eq("phone", cleanPhone)
          .maybeSingle();

        if (existingPhone) {
          setError(
            `This phone number is already registered with another ${role} account.`,
          );
          setChecking(false);
          return;
        }
      }

      // ৩. Brevo SMTP দিয়ে ইমেইলে ৬-সংখ্যার OTP পাঠানো
      await sendOtpToEmail(cleanEmail);
      setOtp("");
      setStep("verify-otp");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send verification code right now.",
      );
    } finally {
      setChecking(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setError("Please enter the 6-digit code sent to your email.");
      return;
    }

    setVerifyingOtp(true);
    try {
      const res = await fetch("/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          otp: cleanOtp,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        setVerifyingOtp(false);
        return;
      }

      onProceedToPin();
    } catch {
      setError("Verification failed. Please try again.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0) return;
    setError("");
    setResending(true);
    try {
      await sendOtpToEmail(formData.email.trim().toLowerCase());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to resend verification code.",
      );
    } finally {
      setResending(false);
    }
  };

  // ==================== OTP VERIFICATION STEP ====================
  if (step === "verify-otp") {
    return (
      <div className="w-full space-y-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setError("");
              setStep("details");
            }}
            className="inline-flex items-center gap-1 text-[11px] font-mono uppercase text-neutral-400 hover:text-neutral-950 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3 w-3" /> Change Email
          </button>
          <span className="text-[10px] font-mono uppercase bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-emerald-700 rounded-xs">
            Email Verification
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-emerald-600 text-[10px] font-mono uppercase tracking-widest">
            <MailCheck className="h-3.5 w-3.5" />
            <span>Code Sent</span>
          </div>
          <h3 className="text-lg sm:text-xl font-serif text-neutral-950">
            Check your inbox.
          </h3>
          <p className="text-xs text-neutral-500 leading-relaxed">
            We sent a 6-digit verification code to{" "}
            <span className="font-mono text-neutral-900 font-medium break-all">
              {formData.email.trim().toLowerCase()}
            </span>
            .
          </p>
        </div>

        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-1.5">
              6-Digit Verification Code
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
            <p className="text-[11px] font-mono text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-xs">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={verifyingOtp || otp.length !== 6}
            className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-60 transition-colors cursor-pointer rounded-xs"
          >
            {verifyingOtp ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Verifying Code...</span>
              </>
            ) : (
              <>
                <span>Verify &amp; Set PIN</span>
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
            onClick={handleResendOtp}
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

  // ==================== REGISTRATION DETAILS STEP ====================
  return (
    <div className="w-full space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-[11px] font-mono uppercase text-neutral-400 hover:text-neutral-950 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3 w-3" /> Back
        </button>
        <span className="text-[10px] font-mono uppercase bg-neutral-100 border border-neutral-200 px-2 py-0.5 text-neutral-600 rounded-xs">
          {role}
        </span>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-1">
            {role === "individual" ? "Full Name" : "Company Name"}
          </label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder={
              role === "individual"
                ? "Enter your full name"
                : "Enter company name"
            }
            className="w-full border border-neutral-200 bg-neutral-50/50 px-3.5 sm:px-4 py-2.5 text-sm outline-none focus:border-neutral-950 focus:bg-white rounded-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-1">
            Email
          </label>
          <input
            type="email"
            required
            value={formData.email}
            onChange={(e) => {
              setError("");
              setFormData({ ...formData, email: e.target.value });
            }}
            placeholder="Enter email address"
            className="w-full border border-neutral-200 bg-neutral-50/50 px-3.5 sm:px-4 py-2.5 text-sm outline-none focus:border-neutral-950 focus:bg-white rounded-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-neutral-600 mb-1">
            Phone Number
          </label>
          <div className="w-full min-w-0 border border-neutral-200 bg-neutral-50/50 px-3 py-0.5 rounded-xs focus-within:border-neutral-950 focus-within:bg-white [&_.PhoneInput]:flex [&_.PhoneInput]:items-center [&_.PhoneInput]:gap-2 [&_.PhoneInput]:min-w-0 [&_.PhoneInputCountry]:border-r [&_.PhoneInputCountry]:border-neutral-200 [&_.PhoneInputCountry]:pr-2 [&_.PhoneInputCountry]:shrink-0 [&_.PhoneInputCountryIcon]:w-5 [&_.PhoneInputCountryIcon]:h-3.5 [&_.PhoneInputInput]:w-full [&_.PhoneInputInput]:min-w-0 [&_.PhoneInputInput]:bg-transparent [&_.PhoneInputInput]:py-2 [&_.PhoneInputInput]:text-sm [&_.PhoneInputInput]:font-mono [&_.PhoneInputInput]:outline-none">
            <PhoneInput
              international
              defaultCountry="IN"
              value={formData.phonenumber}
              onChange={(val) => {
                setError("");
                setFormData({ ...formData, phonenumber: val || "" });
              }}
              placeholder="Enter phone number"
            />
          </div>
        </div>

        {/* ✅ Terms & Conditions + Privacy Policy Checkbox */}
        <div
          className={`p-3 rounded-xs border transition-colors ${
            termsError
              ? "bg-red-50/70 border-red-300"
              : "bg-neutral-50/70 border-neutral-200"
          }`}
        >
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreedToTerms}
              onChange={(e) => {
                setError("");
                setAgreedToTerms(e.target.checked);
                if (e.target.checked) setTermsError(false);
              }}
              className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-neutral-950 rounded-xs border-neutral-300 cursor-pointer"
            />
            <span className="text-[11px] leading-relaxed text-neutral-600">
              I agree to SutraNet&apos;s{" "}
              <a
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-neutral-950 underline underline-offset-2 hover:text-neutral-700"
              >
                Terms &amp; Conditions
              </a>{" "}
              and{" "}
              <a
                href="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-neutral-950 underline underline-offset-2 hover:text-neutral-700"
              >
                Privacy Policy
              </a>
              . *
            </span>
          </label>

          {termsError && (
            <p className="text-[10.5px] font-mono text-red-600 mt-1.5 pl-6">
              Please tick the box to accept Terms &amp; Conditions and Privacy
              Policy before continuing.
            </p>
          )}
        </div>

        {error && (
          <p className="text-[11px] font-mono text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-xs">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={checking}
          className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer rounded-xs"
        >
          {checking ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Sending Verification Code...</span>
            </>
          ) : (
            <>
              <span>Verify Email &amp; Continue</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>

      {/* ডিভাইডার এবং Google Sign-Up বাটন */}
      <div className="relative flex items-center py-0.5">
        <div className="grow border-t border-neutral-200" />
        <span className="shrink mx-3 text-[10px] font-mono uppercase tracking-widest text-neutral-400">
          Or
        </span>
        <div className="grow border-t border-neutral-200" />
      </div>

      <GoogleAuthButton label="Sign up with Google" role={role} />
    </div>
  );
}
