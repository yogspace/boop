import type { MetadataRoute } from "next";
import { serverUrl } from "@/lib/server-url";

/**
 * Search engines may read the pages. Not: the admin, the API and the
 * internal routes.
 */
const robots = (): MetadataRoute.Robots => ({
  rules: [
    {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/next/"],
    },
  ],
  sitemap: `${serverUrl()}/sitemap.xml`,
  host: serverUrl(),
});

export default robots;
