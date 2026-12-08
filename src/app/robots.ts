import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.boralogis.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/bora-cms-9x7k2p", "/bora-cms-9x7k2p/", "/api/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
