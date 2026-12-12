import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  // /go/ links are redirects to other sites, not pages; /planner is private.
  // The LinkHub product's pages (/u/, /edit, /start, /sign-in) stay out of search until its launch.
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/go/", "/planner", "/u/", "/edit", "/start", "/sign-in"] }],
    sitemap: new URL("/sitemap.xml", SITE_URL).href,
  };
}
