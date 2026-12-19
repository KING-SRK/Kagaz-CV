"use client";

import { useEffect, useState } from "react";
import {
  X,
  KeyRound,
  Loader2,
  MailCheck,
  RefreshCw,
  Check,
  Lock,
  Unlock,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  profileId: string;
  onLockChange?: (locked: boolean) => void;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default function CardPinModal({
  isOpen,
  onClose,
  profileId,
  onLockChange,
}: Props) {
  const [loading, setLoading] = useState(true);
  const [profileEmail, setProfileEmail] = useState("");
  const [cardLocked, setCardLocked] = useState(false);
  const [hasCardPin, setHasCardPin] = useState(false);

  const [cardPinInput, setCardPinInput] = useState("");
  const [confirmCardPinInput, setConfirmCardPinInput] = useState("");
  const [pinSaving, setPinSaving] = useState(false);
  const [lockSaving, setLockSaving] = useState(false);

  const [forgotStep, setForgotStep] = useState<"idle" | "otp-sent">("idle");
  const [otpInput, setOtpInput] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  useEffect(() => {
    if (!isOpen || !profileId) return;

    async function loadCardSecurity() {
      setLoading(true);
      setErrorMsg(null);
      setNotice(null);
      setCardPinInput("");
      setConfirmCardPinInput("");
      setOtpInput("");
      setForgotStep("idle");
      setOtpVerified(false);

      const column = UUID_REGEX.test(profileId) ? "id" : "kagaz_id";
      const { data, error } = await supabase
        .from("profiles")
        .select("email, is_card_locked, card_pin_hash")
        .eq(column, profileId)
        .maybeSingle();

      if (error) {
        setErrorMsg(error.message);
      } else if (data) {
        const locked = Boolean(data.is_card_locked);
        setProfileEmail(
          String(data.email || "")
            .trim()
            .toLowerCase(),
        );
        setCardLocked(locked);
        setHasCardPin(Boolean(data.card_pin_hash));
        onLockChange?.(locked);
      }
      setLoading(false);
    }

    void loadCardSecurity();
  }, [isOpen, profileId, onLockChange]);

  const handleToggleLock = async () => {
    if (!profileId) return;
    const nextLocked = !cardLocked;

    if (nextLocked && !hasCardPin) {
      setErrorMsg("Set a 6-digit Card PIN first before locking the card.");
      return;
    }

    setLockSaving(true);
    setErrorMsg(null);
    setNotice(null);

    const column = UUID_REGEX.test(profileId) ? "id" : "kagaz_id";
    const { data, error } = await supabase
      .from("profiles")
      .update({ is_card_locked: nextLocked })
      .eq(column, profileId)
      .select("id");

    setLockSaving(false);

    if (error || !data || data.length === 0) {
      setErrorMsg(error?.message || "Failed to update card lock status.");
      return;
    }

    setCardLocked(nextLocked);
    onLockChange?.(nextLocked);
    setNotice(
      nextLocked
        ? "Card locked. Visitors will need your 6-digit Card PIN."
        : "Card unlocked for public scan.",
    );
  };

  const handleSendForgotOtp = async () => {
    if (!profileEmail) {
      setErrorMsg("No email linked to this profile for OTP recovery.");
      return;
    }
    setSendingOtp(true);
    setErrorMsg(null);
    setNotice(null);

    try {
      const res = await fetch("/api/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: profileEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to send OTP.");
        return;
      }
      setForgotStep("otp-sent");
      setOtpCooldown(60);
      setNotice(`6-digit OTP sent to ${profileEmail}.`);
    } catch {
      setErrorMsg("Unable to send OTP right now.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyForgotOtp = async () => {
    if (!profileEmail || otpInput.trim().length !== 6) {
      setErrorMsg("Enter the 6-digit OTP sent to your email.");
      return;
    }
    setVerifyingOtp(true);
    setErrorMsg(null);
    setNotice(null);

    try {
      const res = await fetch("/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: profileEmail,
          otp: otpInput.trim(),
          purpose: "card-pin-reset",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Invalid OTP.");
        return;
      }
      setOtpVerified(true);
      setNotice("OTP verified! Set your new 6-digit Card PIN below.");
    } catch {
      setErrorMsg("OTP verification failed.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSaveCardPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);

    if (!/^\d{6}$/.test(cardPinInput)) {
      setErrorMsg("Card PIN must be exactly 6 digits.");
      return;
    }
    if (cardPinInput !== confirmCardPinInput) {
      setErrorMsg("Card PIN and Confirm PIN do not match.");
      return;
    }
    if (hasCardPin && !otpVerified) {
      setErrorMsg("Verify email OTP first to replace your existing Card PIN.");
      return;
    }

    setPinSaving(true);
    try {
      const res = await fetch("/api/card-pin/set", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId,
          pin: cardPinInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save 6-digit Card PIN.");
        return;
      }

      setHasCardPin(true);
      setCardPinInput("");
      setConfirmCardPinInput("");
      setOtpInput("");
      setForgotStep("idle");
      setOtpVerified(false);
      setNotice("6-digit Card PIN saved securely.");
    } catch {
      setErrorMsg("Could not save Card PIN right now.");
    } finally {
      setPinSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3">
      <div className="bg-white border border-neutral-300 w-full max-w-md rounded-md shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-neutral-200 bg-neutral-50">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-neutral-900" />
            <div>
              <h3 className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-neutral-950">
                6-Digit Card PIN &amp; Lock
              </h3>
              <p className="text-[10.5px] text-neutral-500">
                Separate from your 4-digit account login PIN
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-500 hover:text-neutral-950 hover:bg-neutral-200 rounded-xs cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {loading ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-neutral-600" />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 border border-neutral-200 bg-neutral-50 p-3 rounded-xs">
                <div>
                  <p className="text-xs font-mono font-bold uppercase text-neutral-900">
                    Card Status
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    {hasCardPin
                      ? "6-digit Card PIN configured"
                      : "Set a 6-digit PIN to enable lock"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={lockSaving}
                  onClick={handleToggleLock}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono uppercase rounded-xs border cursor-pointer ${
                    cardLocked
                      ? "bg-amber-100 border-amber-400 text-amber-950 font-bold"
                      : "bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold"
                  }`}
                >
                  {lockSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : cardLocked ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5" />
                  )}
                  <span>{cardLocked ? "Locked" : "Unlocked"}</span>
                </button>
              </div>

              {hasCardPin && !otpVerified && (
                <div className="flex items-center justify-between gap-2 border border-neutral-200 p-3 rounded-xs">
                  <span className="text-[11px] text-neutral-600">
                    Forgot or changing your Card PIN?
                  </span>
                  <button
                    type="button"
                    disabled={sendingOtp || otpCooldown > 0}
                    onClick={handleSendForgotOtp}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-mono uppercase border border-neutral-300 bg-white hover:bg-neutral-100 rounded-xs cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {sendingOtp ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3 w-3" />
                    )}
                    <span>
                      {otpCooldown > 0 ? `${otpCooldown}s` : "Forgot PIN"}
                    </span>
                  </button>
                </div>
              )}

              {forgotStep === "otp-sent" && !otpVerified && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) =>
                      setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="6-digit OTP"
                    className="flex-1 border border-neutral-300 px-3 py-2 text-xs font-mono tracking-widest rounded-xs"
                  />
                  <button
                    type="button"
                    disabled={verifyingOtp || otpInput.length !== 6}
                    onClick={handleVerifyForgotOtp}
                    className="inline-flex items-center gap-1 px-3 py-2 text-[11px] font-mono uppercase bg-emerald-700 text-white hover:bg-emerald-800 rounded-xs cursor-pointer disabled:opacity-50"
                  >
                    {verifyingOtp ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <MailCheck className="h-3.5 w-3.5" />
                    )}
                    <span>Verify</span>
                  </button>
                </div>
              )}

              {(!hasCardPin || otpVerified) && (
                <form onSubmit={handleSaveCardPin} className="space-y-2.5">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={cardPinInput}
                    onChange={(e) =>
                      setCardPinInput(
                        e.target.value.replace(/\D/g, "").slice(0, 6),
                      )
                    }
                    placeholder="New 6-digit Card PIN"
                    className="w-full border border-neutral-300 px-3 py-2 text-xs font-mono tracking-widest rounded-xs"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={confirmCardPinInput}
                    onChange={(e) =>
                      setConfirmCardPinInput(
                        e.target.value.replace(/\D/g, "").slice(0, 6),
                      )
                    }
                    placeholder="Confirm 6-digit Card PIN"
                    className="w-full border border-neutral-300 px-3 py-2 text-xs font-mono tracking-widest rounded-xs"
                  />
                  <button
                    type="submit"
                    disabled={pinSaving}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-mono uppercase bg-neutral-950 text-white hover:bg-neutral-800 rounded-xs cursor-pointer disabled:opacity-50"
                  >
                    {pinSaving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {hasCardPin ? "Update Card PIN" : "Save 6-Digit PIN"}
                    </span>
                  </button>
                </form>
              )}

              {notice && (
                <p className="text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xs">
                  {notice}
                </p>
              )}
              {errorMsg && (
                <p className="text-[11px] font-mono text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xs">
                  {errorMsg}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
