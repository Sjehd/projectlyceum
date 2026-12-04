import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/config/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/admin/", "/api/", "/auth/", "/submit", "/login"],
    },
    sitemap: `${SITE_CONFIG.url}/sitemap.xml`,
  };
}
