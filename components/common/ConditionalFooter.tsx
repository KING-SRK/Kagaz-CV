"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import Footer from "./Footer";

function FooterContent() {
  const pathname = usePathname();

  if (pathname?.startsWith("/create-cv")) {
    return null;
  }

  return <Footer />;
}

export default function ConditionalFooter() {
  return (
    <Suspense fallback={null}>
      <FooterContent />
    </Suspense>
  );
}
