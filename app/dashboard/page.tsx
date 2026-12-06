// app/dashboard/page.tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getIndividualProfile } from "@/lib/individualService";
import { getCompanyProfile } from "@/lib/organizationService";
import {
  getActiveSession,
  createUserSession,
  clearUserSession,
} from "@/app/auth/_utils/session";

export default function DashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    async function checkRoleAndRedirect() {
      // ✅ ২৪ ঘণ্টার অ্যাক্টিভ সেশন চেক করা হচ্ছে
      const session = getActiveSession();

      if (!session) {
        router.replace("/auth");
        return;
      }

      const { id: activeId, role: savedRole } = session;

      // ১. যদি সেশনে স্পষ্টভাবে 'individual' লেখা থাকে
      if (savedRole === "individual") {
        const { data: indData } = await getIndividualProfile(activeId);
        if (indData) {
          router.replace("/dashboard/individual");
          return;
        }
      }

      // ২. যদি সেশনে স্পষ্টভাবে 'organization' লেখা থাকে
      if (savedRole === "organization") {
        const { data: orgData } = await getCompanyProfile(activeId);
        if (orgData) {
          router.replace("/dashboard/organization");
          return;
        }
      }

      // ৩. ফলব্যাক: ডেটাবেজ থেকে খুঁজে সেশন আপডেট করা
      const { data: indData } = await getIndividualProfile(activeId);
      if (indData) {
        createUserSession(activeId, indData.kagaz_id || "", "individual");
        router.replace("/dashboard/individual");
        return;
      }

      const { data: orgData } = await getCompanyProfile(activeId);
      if (orgData) {
        createUserSession(activeId, orgData.kagaz_id || "", "organization");
        router.replace("/dashboard/organization");
        return;
      }

      // কোথাও না পাওয়া গেলে সেশন মুছে /auth-এ পাঠানো
      clearUserSession();
      router.replace("/auth");
    }

    checkRoleAndRedirect();
  }, [router]);

  return (
    <div className="min-h-screen bg-[#FDFCFB] flex flex-col items-center justify-center gap-3 text-neutral-500 font-mono text-xs">
      <Loader2 className="h-6 w-6 animate-spin text-neutral-900" />
      <span>Redirecting to your dashboard workspace...</span>
    </div>
  );
}
