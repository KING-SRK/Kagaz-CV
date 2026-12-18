"use client";

import { usePathname } from "next/navigation";
import Footer from "./Footer";

export default function ConditionalFooter() {
  const pathname = usePathname();

  if (pathname?.startsWith("/create-cv")) {
    return null;
  }

  return <Footer />;
}
