import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    // The public website may be indexed; the application behind sign-in may not.
    rules: { userAgent: "*", allow: ["/$", "/features", "/how-it-works", "/for-laboratories", "/for-technicians", "/about", "/contact"], disallow: "/" },
    sitemap: `${base}/sitemap.xml`,
  };
}
