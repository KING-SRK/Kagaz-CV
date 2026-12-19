// app/api/card-pin/verify/route.ts
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createClient } from "@supabase/supabase-js";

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

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const kagazId = (body?.kagazId || "").toString().trim();
    const pin = (body?.pin || "").toString().trim();

    if (!kagazId || !/^\d{6}$/.test(pin)) {
      return NextResponse.json(
        { error: "Valid Card ID and 6-digit PIN are required." },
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

    const column = UUID_REGEX.test(kagazId) ? "id" : "kagaz_id";
    const { data: profile, error } = await supabaseAdmin
      .from("profiles")
      .select("id, is_card_locked, card_pin_hash")
      .eq(column, kagazId)
      .maybeSingle();

    if (error || !profile) {
      return NextResponse.json(
        { error: "Card profile not found." },
        { status: 404 },
      );
    }

    if (!profile.is_card_locked) {
      return NextResponse.json({ unlocked: true });
    }

    if (!profile.card_pin_hash) {
      return NextResponse.json(
        { error: "Card is locked, but no 6-digit PIN is configured." },
        { status: 403 },
      );
    }

    const isMatch = await bcrypt.compare(pin, profile.card_pin_hash);
    if (!isMatch) {
      return NextResponse.json(
        { error: "Incorrect 6-digit Card PIN." },
        { status: 401 },
      );
    }

    return NextResponse.json({ unlocked: true });
  } catch (err) {
    console.error("Verify card PIN error:", err);
    return NextResponse.json(
      { error: "Failed to verify Card PIN." },
      { status: 500 },
    );
  }
}
