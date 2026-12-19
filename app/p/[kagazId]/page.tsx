import { Suspense } from "react";
import type { Metadata } from "next";
import { supabase } from "@/lib/supabaseClient";
import PublicIdentityClient from "./components/PublicIdentityClient";

type Props = {
  params: Promise<{ kagazId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const kagazId = decodeURIComponent(resolvedParams.kagazId || "");

  if (!kagazId) {
    return {
      title: "Verified Digital Identity",
    };
  }

  // ১. Individual প্রোফাইল চেক করা হচ্ছে
  const { data: indData } = await supabase
    .from("profiles")
    .select(
      "full_name, title, bio, avatar_url, city, state, kagaz_id, is_card_locked",
    )
    .eq("kagaz_id", kagazId)
    .maybeSingle();

  if (indData && indData.full_name) {
    if (indData.is_card_locked) {
      return {
        title: `Locked Card (${indData.kagaz_id})`,
        description:
          "This SutraNet smart card is currently locked. Enter the 6-digit Card PIN to view.",
        robots: {
          index: false,
          follow: false,
        },
      };
    }

    const locationText = [indData.city, indData.state]
      .filter(Boolean)
      .join(", ");
    const roleText = indData.title ? ` — ${indData.title}` : "";
    const title = `${indData.full_name}${roleText} (${indData.kagaz_id})`;
    const description =
      indData.bio?.trim() ||
      `View verified SutraNet digital identity, skills, and portfolio of ${indData.full_name}${locationText ? ` from ${locationText}` : ""}.`;
    const imageUrl = indData.avatar_url || "/images/sutranet-logo.png";

    return {
      title,
      description,
      alternates: {
        canonical: `/p/${encodeURIComponent(kagazId)}`,
      },
      openGraph: {
        type: "profile",
        title: `${title} | SutraNet`,
        description,
        url: `https://sutranet.thegrowtech.in/p/${encodeURIComponent(kagazId)}`,
        images: [
          {
            url: imageUrl,
            width: 800,
            height: 800,
            alt: indData.full_name,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: `${title} | SutraNet`,
        description,
        images: [imageUrl],
      },
    };
  }

  // ২. Organization প্রোফাইল চেক করা হচ্ছে
  const { data: compData } = await supabase
    .from("company_profiles")
    .select("company_name, industry, short_description, logo_url, kagaz_id")
    .eq("kagaz_id", kagazId)
    .maybeSingle();

  if (compData && compData.company_name) {
    const industryText = compData.industry ? ` — ${compData.industry}` : "";
    const title = `${compData.company_name}${industryText} (${compData.kagaz_id})`;
    const description =
      compData.short_description?.trim() ||
      `Official verified business profile, services, and portfolio of ${compData.company_name} on SutraNet.`;
    const imageUrl = compData.logo_url || "/images/sutranet-logo.png";

    return {
      title,
      description,
      alternates: {
        canonical: `/p/${encodeURIComponent(kagazId)}`,
      },
      openGraph: {
        type: "website",
        title: `${title} | SutraNet`,
        description,
        url: `https://sutranet.thegrowtech.in/p/${encodeURIComponent(kagazId)}`,
        images: [
          {
            url: imageUrl,
            width: 800,
            height: 800,
            alt: compData.company_name,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: `${title} | SutraNet`,
        description,
        images: [imageUrl],
      },
    };
  }

  // ৩. কোনো রেকর্ড না পাওয়া গেলে ডিফল্ট মেটাডেটা
  return {
    title: `Identity ${kagazId} — Not Found`,
    description: "Verify digital identities and business profiles on SutraNet.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

async function ResolvedPublicIdentity({ params }: Props) {
  const resolvedParams = await params;
  const kagazId = decodeURIComponent(resolvedParams.kagazId || "");

  const { data: indLock } = await supabase
    .from("profiles")
    .select("is_card_locked")
    .eq("kagaz_id", kagazId)
    .maybeSingle();

  return (
    <PublicIdentityClient
      kagazId={kagazId}
      isCardLocked={Boolean(indLock?.is_card_locked)}
    />
  );
}

export default function PublicIdentityPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-64px)] bg-neutral-50 flex items-center justify-center p-4">
          <p className="text-xs font-mono uppercase tracking-widest text-neutral-500">
            Loading Identity...
          </p>
        </div>
      }
    >
      <ResolvedPublicIdentity params={params} />
    </Suspense>
  );
}
