// app/api/card-pin/set/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { createClient } from "@supabase/supabase-js";

const SECRET =
  process.env.BREVO_SMTP_PASS || "sutranet-otp-fallback-secret-key";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function verifyResetCookie(
  rawCookie: string | undefined,
  email: string,
): boolean {
  if (!rawCookie || !email) return false;
  try {
    const parsed = JSON.parse(rawCookie) as {
      email: string;
      expiresAt: number;
      signature: string;
    };
    if (parsed.email !== email.toLowerCase().trim()) return false;
    if (Date.now() > parsed.expiresAt) return false;

    const payload = `card-pin-reset:${parsed.email}:${parsed.expiresAt}`;
    const expected = crypto
      .createHmac("sha256", SECRET)
      .update(payload)
      .digest("hex");

    return (
      expected.length === parsed.signature.length &&
      crypto.timingSafeEqual(
        Buffer.from(expected),
        Buffer.from(parsed.signature),
      )
    );
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const profileId = (body?.profileId || "").toString().trim();
    const pin = (body?.pin || "").toString().trim();

    if (!profileId) {
      return NextResponse.json(
        { error: "Profile ID is required." },
        { status: 400 },
      );
    }

    if (!/^\d{6}$/.test(pin)) {
      return NextResponse.json(
        { error: "Card PIN must be exactly 6 digits." },
        { status: 400 },
      );
    }

    const supabaseAdmin = getAdminSupabase();
    if (!supabaseAdmin) {
      return NextResponse.json(
        { error: "Server Supabase configuration is missing." },
        { status: 500 },
      );
    }

    const column = UUID_REGEX.test(profileId) ? "id" : "kagaz_id";
    const { data: profile, error: fetchError } = await supabaseAdmin
      .from("profiles")
      .select("id, email, card_pin_hash")
      .eq(column, profileId)
      .maybeSingle();

    if (fetchError || !profile) {
      return NextResponse.json(
        { error: "Profile not found." },
        { status: 404 },
      );
    }

    // আগে থেকে Card PIN সেট করা থাকলে OTP-verified reset cookie বাধ্যতামূলক
    if (profile.card_pin_hash) {
      const cookieStore = await cookies();
      const resetCookie = cookieStore.get(
        "sutranet_card_pin_reset_verified",
      )?.value;
      const profileEmail = (profile.email || "")
        .toString()
        .trim()
        .toLowerCase();

      if (!verifyResetCookie(resetCookie, profileEmail)) {
        return NextResponse.json(
          {
            error:
              "Please verify your email OTP before replacing an existing Card PIN.",
          },
          { status: 403 },
        );
      }
    }

    const salt = await bcrypt.genSalt(10);
    const cardPinHash = await bcrypt.hash(pin, salt);

    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ card_pin_hash: cardPinHash })
      .eq("id", profile.id);

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message || "Failed to save Card PIN." },
        { status: 500 },
      );
    }

    const response = NextResponse.json({
      success: true,
      message: "6-digit Card PIN updated securely.",
    });
    response.cookies.delete("sutranet_card_pin_reset_verified");
    return response;
  } catch (err) {
    console.error("Set card PIN error:", err);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 },
    );
  }
}
