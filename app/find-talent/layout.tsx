import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Find Verified Talent & Professionals",
  description:
    "Discover and hire verified professionals, developers, designers, and skilled talent across India by skills, sector, city, or SutraNet ID.",
  keywords: [
    "Find Verified Talent",
    "Hire Developers India",
    "Verified Professionals Directory",
    "SutraNet Talent Search",
    "Freelancers and Job Seekers India",
  ],
  alternates: {
    canonical: "/find-talent",
  },
  openGraph: {
    title: "Find Verified Talent & Professionals | SutraNet",
    description:
      "Search verified individuals by skills, experience, location, or Kagaz ID on SutraNet.",
    url: "https://sutranet.thegrowtech.in/find-talent",
  },
};

export default function FindTalentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
