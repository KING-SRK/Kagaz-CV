import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Find Verified Organizations & Enterprises",
  description:
    "Explore verified companies, startups, agencies, and service providers on SutraNet. Filter by industry, services, hiring status, or Enterprise ID.",
  keywords: [
    "Verified Companies Directory India",
    "Find Business & Enterprises",
    "Startups and Agencies India",
    "SutraNet Enterprise Directory",
    "Verified Service Providers",
  ],
  alternates: {
    canonical: "/find-enterprise",
  },
  openGraph: {
    title: "Find Verified Organizations & Enterprises | SutraNet",
    description:
      "Connect with verified businesses, startups, and hiring enterprises across India on SutraNet.",
    url: "https://sutranet.thegrowtech.in/find-enterprise",
  },
};

export default function FindEnterpriseLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
