// app/dashboard/individual/components/DuoSplitCard.tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";
import {
  UserCheck,
  Phone,
  MapPin,
  Mail,
  User,
  ShieldCheck,
  CalendarFold,
} from "lucide-react";
import { CardProps } from "./types";

function formatField(val?: string | null): { text: string; isEmpty: boolean } {
  const clean = (val || "").trim();
  if (!clean || clean.toLowerCase() === "not set") {
    return { text: "Not Set", isEmpty: true };
  }
  return { text: clean, isEmpty: false };
}

export default function DuoSplitCard({
  kagazId,
  data,
  userProfileUrl,
}: CardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  const idField = formatField(kagazId);
  const nameField = formatField(data.name);
  const titleField = formatField(data.title);
  const dobField = formatField(data.dob);
  const genderField = formatField(data.gender);
  const phoneField = formatField(data.phone);
  const addressField = formatField(data.address);
  const emailField = formatField(data.email);

  const frontContent = (
    <div
      className="w-full h-full rounded-2xl shadow-xl border border-neutral-500 flex overflow-hidden text-neutral-900"
      style={{
        backgroundImage: "url('/cards/ind-front-bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* বাঁদিকের অংশ: নাম, পদবি ও কন্টাক্ট ইনফো */}
      <div className="w-[62%] h-full p-4 sm:p-5 flex flex-col justify-between relative z-10">
        {/* ওপরের SutraNet লোগো ও নাম */}
        <div className="flex items-center justify-start gap-2 z-10">
          <img
            src="/images/sutranet-logo.png"
            alt="SutraNet Logo"
            className="w-6 h-6 rounded-sm"
          />
          <span className="text-sm font-semibold tracking-wide text-slate-900 font-mono">
            Sutra
            <span className="font-serif italic font-light text-neutral-900">
              Net
            </span>
          </span>
        </div>

        {/* মাঝখানের অংশ: আইডি ঠিক মাঝে হাইলাইটেড */}
        <div className="py-0.5 text-center flex justify-center items-center gap-2 px-2.5 rounded-md w-fit mx-auto">
          <span
            className={`text-base sm:text-lg font-mono font-bold tracking-wider ${
              idField.isEmpty
                ? "text-neutral-400 italic font-normal"
                : "text-neutral-950"
            }`}
          >
            {idField.text}
          </span>
        </div>

        {/* বড় Square প্রোফাইল ছবি ও নাম-রোল */}
        <div className="flex items-center gap-3 my-0.5">
          <div className="h-14 w-14 sm:h-15 sm:w-15 rounded-lg border border-neutral-400 bg-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
            {data.avatarUrl ? (
              <Image
                src={data.avatarUrl}
                alt="Avatar"
                width={64}
                height={64}
                unoptimized
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="h-6 w-6 text-neutral-700" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-0.5">
            <h2
              className={`text-sm sm:text-base font-serif font-bold truncate tracking-wide leading-tight ${
                nameField.isEmpty
                  ? "text-neutral-400 italic font-normal"
                  : "text-neutral-950"
              }`}
            >
              {nameField.text}
            </h2>
            <p
              className={`text-[9.5px] sm:text-[10px] font-mono font-semibold tracking-wider uppercase truncate ${
                titleField.isEmpty
                  ? "text-neutral-400 italic font-normal"
                  : "text-neutral-700"
              }`}
            >
              {titleField.text}
            </p>
          </div>
        </div>

        {/* নিচের অংশ: জন্মতারিখ, লিঙ্গ, ফোন, লোকেশন ও ইমেইল */}
        <div className="space-y-1 text-[10px] font-mono text-neutral-900 border-t border-neutral-300 pt-1.5">
          <div className="flex items-center gap-5 truncate">
            <div className="flex items-center gap-2 truncate">
              <div className="p-0.5 text-slate-950 rounded-xs shrink-0">
                <CalendarFold className="h-3 w-3" />
              </div>
              <span
                className={`truncate font-medium ${
                  dobField.isEmpty ? "text-neutral-400 italic" : ""
                }`}
              >
                {dobField.text}
              </span>
            </div>

            <div className="flex items-center gap-2 truncate">
              <div className="p-0.5 text-slate-950 rounded-xs shrink-0">
                <UserCheck className="h-3 w-3" />
              </div>
              <span
                className={`truncate font-medium ${
                  genderField.isEmpty ? "text-neutral-400 italic" : ""
                }`}
              >
                {genderField.text}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 truncate">
            <div className="p-0.5 text-slate-950 rounded-xs shrink-0">
              <Phone className="h-3 w-3" />
            </div>
            <span
              className={`truncate font-medium ${
                phoneField.isEmpty ? "text-neutral-400 italic" : ""
              }`}
            >
              {phoneField.text}
            </span>
          </div>

          <div className="flex items-center gap-2 truncate">
            <div className="p-0.5 text-slate-950 rounded-xs shrink-0">
              <MapPin className="h-3 w-3" />
            </div>
            <span
              className={`truncate font-medium ${
                addressField.isEmpty ? "text-neutral-400 italic" : ""
              }`}
            >
              {addressField.text}
            </span>
          </div>

          <div className="flex items-center gap-2 truncate">
            <div className="p-0.5 text-slate-950 rounded-xs shrink-0">
              <Mail className="h-3 w-3" />
            </div>
            <span
              className={`truncate font-medium ${
                emailField.isEmpty ? "text-neutral-400 italic" : ""
              }`}
            >
              {emailField.text}
            </span>
          </div>
        </div>
      </div>

      {/* ডানদিকের অংশ: ওপরে গ্রিন ভেরিফাইড ব্যাজ এবং একদম নিচে ইউজারের কিউআর কোড */}
      <div className="w-[38%] h-full relative z-10 flex flex-col justify-between items-end pt-2 p-4 pr-5 text-white">
        <div className="flex items-center gap-1 bg-emerald-950/80 border border-emerald-500/40 px-1.5 py-0.5 rounded-full text-[7px] font-mono tracking-wider text-emerald-300 shadow-xs">
          <ShieldCheck className="h-2.5 w-2.5 text-emerald-400 shrink-0" />
          <span>VERIFIED</span>
        </div>

        <div className="p-1.5 bg-white rounded-lg shadow-md border border-neutral-700 mt-auto">
          <QRCodeSVG value={userProfileUrl} size={56} level="M" />
        </div>
      </div>
    </div>
  );

  const backContent = (
    <div
      className="w-full h-full rounded-2xl p-5 flex flex-col justify-between text-white shadow-xl border border-neutral-800"
      style={{
        backgroundImage: "url('/cards/ind-back-bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* ওপরের অংশ: লোগো ও নাম */}
      <div className="flex items-center justify-end gap-2.5 z-10">
        <img
          src="/images/sutranet-logo.png"
          alt="SutraNet Logo"
          className="w-6 h-6 rounded-sm"
        />
        <span className="text-sm font-semibold tracking-wide text-white font-mono">
          Sutra
          <span className="font-serif italic font-light text-neutral-200">
            Net
          </span>
        </span>
      </div>

      {/* মাঝখানের অংশ: QR কোড */}
      <div className="flex items-center justify-end my-auto relative z-10">
        <div className="p-2 bg-white rounded-xl shadow-lg border border-neutral-700 shrink-0">
          <QRCodeSVG
            value="https://sutra-net.vercel.app/"
            size={72}
            level="M"
          />
        </div>
      </div>

      {/* নিচের ফুটার: এক লাইনের বিবরণ */}
      <div className="flex justify-end items-center text-[9px] sm:text-[9.5px] font-mono text-neutral-200 z-10 font-medium text-right">
        <p>
          Official digital identity &amp; tech <br /> solutions portal.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* দৃশ্যমান 3D ফ্লিপ কার্ড */}
      <div
        onClick={() => setIsFlipped((prev) => !prev)}
        title="Click card to flip"
        className="w-full max-w-110 aspect-1.75/1 mx-auto select-none cursor-pointer"
        style={{ perspective: "1000px" }}
      >
        <div
          className="relative w-full h-full transition-transform duration-700 ease-in-out"
          style={{
            transformStyle: "preserve-3d",
            transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          <div
            className="absolute inset-0 w-full h-full"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
            }}
          >
            {frontContent}
          </div>

          <div
            className="absolute inset-0 w-full h-full"
            style={{
              transform: "rotateY(180deg)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
            }}
          >
            {backContent}
          </div>
        </div>
      </div>

      {/* এক্সপোর্ট-রেডি ফ্ল্যাট কপি (কোনো 3D রোটেশন ছাড়াই দুটো পিঠ একসাথে ডাউনলোডের জন্য) */}
      <div
        aria-hidden="true"
        className="fixed left-[-9999px] top-0 pointer-events-none"
      >
        <div id="card-front-side" style={{ width: 440, height: 265 }}>
          {frontContent}
        </div>
        <div id="card-back-side" style={{ width: 440, height: 265 }}>
          {backContent}
        </div>
      </div>
    </>
  );
}
