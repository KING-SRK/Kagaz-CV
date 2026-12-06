import { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { supabase } from "@/lib/supabaseClient";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours"); // প্রতি ১ ঘণ্টা পরপর Sitemap-এ নতুন ইউজার ও কোম্পানির প্রোফাইল অটোমেটিক আপডেট হবে

  const baseUrl = "https://sutranet.thegrowtech.in";

  // ১. স্ট্যাটিক পাবলিক পেজগুলো
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/community`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/create-cv`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/find-talent`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/find-enterprise`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ];

  // ২. Supabase থেকে সব পার্সোনাল ও কোম্পানি প্রোফাইলের ডাইনামিক লিংক (/p/[kagazId])
  let dynamicProfileRoutes: MetadataRoute.Sitemap = [];

  try {
    const [{ data: individuals }, { data: companies }] = await Promise.all([
      supabase
        .from("profiles")
        .select("kagaz_id, updated_at, created_at")
        .not("kagaz_id", "is", null),
      supabase
        .from("company_profiles")
        .select("kagaz_id, updated_at, created_at")
        .not("kagaz_id", "is", null),
    ]);

    const individualUrls: MetadataRoute.Sitemap = (individuals || [])
      .filter((item) => item.kagaz_id)
      .map((item) => ({
        url: `${baseUrl}/p/${encodeURIComponent(item.kagaz_id)}`,
        lastModified: new Date(
          item.updated_at || item.created_at || new Date(),
        ),
        changeFrequency: "weekly",
        priority: 0.8,
      }));

    const companyUrls: MetadataRoute.Sitemap = (companies || [])
      .filter((item) => item.kagaz_id)
      .map((item) => ({
        url: `${baseUrl}/p/${encodeURIComponent(item.kagaz_id)}`,
        lastModified: new Date(
          item.updated_at || item.created_at || new Date(),
        ),
        changeFrequency: "weekly",
        priority: 0.8,
      }));

    dynamicProfileRoutes = [...individualUrls, ...companyUrls];
  } catch (error) {
    console.error("Sitemap dynamic fetch error:", error);
  }

  return [...staticRoutes, ...dynamicProfileRoutes];
}
