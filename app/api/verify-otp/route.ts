// app/api/verify-otp/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";

const SECRET =
  process.env.BREVO_SMTP_PASS || "sutranet-otp-fallback-secret-key";

function createOtpSignature(email: string, otp: string, expiresAt: number) {
  const payload = `${email.toLowerCase().trim()}:${otp}:${expiresAt}`;
  return crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
}

function createCardPinResetCookiePayload(email: string) {
  const expiresAt = Date.now() + 5 * 60 * 1000;
  const payload = `card-pin-reset:${email.toLowerCase().trim()}:${expiresAt}`;
  const signature = crypto
    .createHmac("sha256", SECRET)
    .update(payload)
    .digest("hex");

  return JSON.stringify({ email, expiresAt, signature });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = (body?.email || "").toString().trim().toLowerCase();
    const otp = (body?.otp || "").toString().trim();
    const purpose = (body?.purpose || "").toString().trim();

    if (!email || !otp) {
      return NextResponse.json(
        { error: "Email and 6-digit verification code are required." },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const rawCookie = cookieStore.get("sutranet_otp_session")?.value;

    if (!rawCookie) {
      return NextResponse.json(
        {
          error: "OTP session expired or not found. Please request a new code.",
        },
        { status: 400 },
      );
    }

    let parsed: { email: string; expiresAt: number; signature: string };
    try {
      parsed = JSON.parse(rawCookie);
    } catch {
      return NextResponse.json(
        { error: "Invalid OTP session. Please request a new code." },
        { status: 400 },
      );
    }

    // ১. ইমেইল মিলছে কি না চেক করা
    if (parsed.email !== email) {
      return NextResponse.json(
        { error: "Email address does not match the OTP request." },
        { status: 400 },
      );
    }

    // ২. ৫ মিনিটের মেয়াদ শেষ হয়েছে কি না চেক করা
    if (Date.now() > parsed.expiresAt) {
      return NextResponse.json(
        { error: "Verification code has expired. Please request a new one." },
        { status: 400 },
      );
    }

    // ৩. ক্রিপ্টোগ্রাফিক সিগনেচার মিলিয়ে দেখা
    const expectedSignature = createOtpSignature(email, otp, parsed.expiresAt);
    const isValid =
      expectedSignature.length === parsed.signature.length &&
      crypto.timingSafeEqual(
        Buffer.from(expectedSignature),
        Buffer.from(parsed.signature),
      );

    if (!isValid) {
      return NextResponse.json(
        { error: "Incorrect verification code. Please check and try again." },
        { status: 400 },
      );
    }

    // ভেরিফাই সফল হলে OTP কুকি মুছে ফেলা
    const response = NextResponse.json({
      success: true,
      verified: true,
      message: "Email verified successfully.",
    });

    response.cookies.delete("sutranet_otp_session");

    // Card PIN রিসেটের জন্য short-lived httpOnly প্রমাণ কুকি সেট করা
    if (purpose === "card-pin-reset") {
      response.cookies.set(
        "sutranet_card_pin_reset_verified",
        createCardPinResetCookiePayload(email),
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 300,
          path: "/",
        },
      );
    }

    return response;
  } catch (err) {
    console.error("Verify OTP route error:", err);
    return NextResponse.json(
      { error: "Failed to verify code. Please try again." },
      { status: 500 },
    );
  }
}
