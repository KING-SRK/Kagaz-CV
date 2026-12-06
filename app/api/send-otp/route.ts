// app/api/send-otp/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import nodemailer from "nodemailer";
import crypto from "crypto";

const SECRET =
  process.env.BREVO_SMTP_PASS || "sutranet-otp-fallback-secret-key";

const MAX_DAILY_OTPS = 3; // দিনে সর্বোচ্চ ৩ বার পাঠানো যাবে

function createOtpSignature(email: string, otp: string, expiresAt: number) {
  const payload = `${email.toLowerCase().trim()}:${otp}:${expiresAt}`;
  return crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = (body?.email || "").toString().trim().toLowerCase();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 },
      );
    }

    // আজকের তারিখ (YYYY-MM-DD) অনুযায়ী ডেইলি লিমিট চেক করা
    const today = new Date().toISOString().slice(0, 10);
    const cookieStore = await cookies();
    const limitCookieRaw = cookieStore.get("sutranet_otp_daily_limit")?.value;

    let dailyRecord: { date: string; counts: Record<string, number> } = {
      date: today,
      counts: {},
    };

    if (limitCookieRaw) {
      try {
        const parsed = JSON.parse(limitCookieRaw);
        if (parsed.date === today && parsed.counts) {
          dailyRecord = parsed;
        }
      } catch {
        // পুরনো বা ভুল কুকি হলে নতুন করে শুরু হবে
      }
    }

    const usedToday = dailyRecord.counts[email] || 0;
    if (usedToday >= MAX_DAILY_OTPS) {
      return NextResponse.json(
        {
          error:
            "Daily OTP limit reached (max 3 per day). Please try again tomorrow.",
        },
        { status: 429 },
      );
    }

    const host = process.env.BREVO_SMTP_HOST || "smtp-relay.brevo.com";
    const port = Number(process.env.BREVO_SMTP_PORT || 587);
    const user = process.env.BREVO_SMTP_USER;
    const pass = process.env.BREVO_SMTP_PASS;
    const senderEmail = process.env.BREVO_SENDER_EMAIL;
    const senderName = process.env.BREVO_SENDER_NAME || "SutraNet";

    if (!user || !pass || !senderEmail) {
      return NextResponse.json(
        { error: "Email service is not configured properly." },
        { status: 500 },
      );
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const expiresAt = Date.now() + 5 * 60 * 1000;
    const signature = createOtpSignature(email, otp, expiresAt);

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: `"${senderName}" <${senderEmail}>`,
      to: email,
      subject: `${otp} is your SutraNet verification code`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 460px; margin: 0 auto; padding: 28px; border: 1px solid #e5e5e5; background-color: #ffffff; color: #141414;">
          <p style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #737373; margin: 0 0 8px;">SutraNet Identity Verification</p>
          <h2 style="font-size: 20px; font-weight: 600; margin: 0 0 16px;">Verify your email address</h2>
          <p style="font-size: 14px; line-height: 1.6; color: #404040; margin: 0 0 20px;">
            Use the 6-digit verification code below to complete your SutraNet authentication. This code will expire in <strong>5 minutes</strong>.
          </p>
          <div style="background-color: #f5f5f5; border: 1px solid #d4d4d4; padding: 16px; text-align: center; margin: 0 0 20px;">
            <span style="font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0a0a0a;">${otp}</span>
          </div>
          <p style="font-size: 12px; color: #737373; margin: 0;">
            Remaining OTP requests for today: ${MAX_DAILY_OTPS - (usedToday + 1)} of ${MAX_DAILY_OTPS}.
          </p>
        </div>
      `,
    });

    const response = NextResponse.json({
      success: true,
      remainingToday: MAX_DAILY_OTPS - (usedToday + 1),
      message: "OTP sent successfully.",
    });

    // ১. OTP ভেরিফিকেশন কুকি (৫ মিনিট)
    response.cookies.set(
      "sutranet_otp_session",
      JSON.stringify({ email, expiresAt, signature }),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 300,
        path: "/",
      },
    );

    // ২. ডেইলি ৩ বার লিমিট কুকি (২৪ ঘণ্টা)
    dailyRecord.counts[email] = usedToday + 1;
    response.cookies.set(
      "sutranet_otp_daily_limit",
      JSON.stringify(dailyRecord),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24,
        path: "/",
      },
    );

    return response;
  } catch (err) {
    console.error("Send OTP SMTP error:", err);
    return NextResponse.json(
      { error: "Failed to send OTP email. Please try again." },
      { status: 500 },
    );
  }
}
