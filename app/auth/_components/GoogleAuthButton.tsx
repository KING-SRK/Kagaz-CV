// app/auth/_components/GoogleAuthButton.tsx
"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

interface GoogleAuthButtonProps {
  label?: string;
  role?: "individual" | "organization";
}

export default function GoogleAuthButton({
  label = "Continue with Google",
  role,
}: GoogleAuthButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);

      // পুরনো কুকি পুরোপুরি মুছে ফেলা হচ্ছে
      document.cookie =
        "sutranet_pending_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";

      // URL প্যারামিটার দিয়ে সরাসরি পাঠানো হচ্ছে যাতে কখনো ভুল না হয়
      const callbackUrl = new URL(`${window.location.origin}/auth/callback`);
      if (role) {
        callbackUrl.searchParams.set("role", role);
      } else {
        callbackUrl.searchParams.set("intent", "login");
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });

      if (error) {
        console.error("Google login error:", error.message);
        setLoading(false);
      }
    } catch (err) {
      console.error("Google auth failed:", err);
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-2">
      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        className="w-full flex items-center justify-center gap-2.5 border border-neutral-300 bg-white hover:bg-neutral-50 py-2.5 px-4 text-xs font-mono uppercase tracking-wider text-neutral-800 transition-colors cursor-pointer rounded-xs shadow-2xs disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin text-neutral-600" />
        ) : (
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
        )}
        <span>{loading ? "Connecting..." : label}</span>
      </button>

      {role && (
        <p className="text-[10.5px] text-center text-neutral-500 leading-relaxed">
          By signing up with Google, you agree to SutraNet&apos;s{" "}
          <a
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-800 font-medium underline underline-offset-2 hover:text-neutral-950"
          >
            Terms &amp; Conditions
          </a>{" "}
          and{" "}
          <a
            href="/privacy-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-800 font-medium underline underline-offset-2 hover:text-neutral-950"
          >
            Privacy Policy
          </a>
          .
        </p>
      )}
    </div>
  );
}
