import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard/", "/auth/", "/onboarding/", "/api/"],
    },
    sitemap: "https://sutranet.thegrowtech.in/sitemap.xml",
  };
}
