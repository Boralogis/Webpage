import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.boralogis.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    { path: "", priority: 1.0 },
    { path: "/company", priority: 0.9 },
    { path: "/logistics", priority: 0.9 },
    { path: "/trade", priority: 0.8 },
    { path: "/brand", priority: 0.6 },
    { path: "/contact", priority: 0.8 },
  ];

  const lastModified = new Date();
  return routes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified,
    changeFrequency: "weekly",
    priority: route.priority,
  }));
}
