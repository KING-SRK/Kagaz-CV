import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free ATS-Friendly CV & Resume Builder Online",
  description:
    "Create and download job-ready, ATS-friendly resumes in PDF for free using 8 modern templates. Auto-sync with your SutraNet profile or build as a guest.",
  keywords: [
    "Free CV Builder Online",
    "ATS Friendly Resume Maker India",
    "Free PDF Resume Generator",
    "Modern CV Templates Free",
    "SutraNet CV Builder",
  ],
  alternates: {
    canonical: "/create-cv",
  },
  openGraph: {
    title: "Free ATS-Friendly CV & Resume Builder | SutraNet",
    description:
      "Design professional A4 resumes with 8 curated templates and instant PDF download—100% free on SutraNet.",
    url: "https://sutranet.thegrowtech.in/create-cv",
  },
};

export default function CreateCvLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
