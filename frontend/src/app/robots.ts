import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { SNAPSHOT_MODE } from "@/lib/snapshot/mode";

/**
 * /robots.txt. Everything public is crawlable except the API and the internal style guide. The social
 * card generator (/api/og) stays open: link previews on X/Twitter honour robots.txt.
 * Search result pages are crawlable but carry "noindex", so their links are followed but they never
 * appear in search engines.
 */
export default function robots(): MetadataRoute.Robots {
  // The preview (snapshot mode) is not the official website: nothing is crawled, no sitemap is offered.
  if (SNAPSHOT_MODE) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: ["/", "/api/og"], disallow: ["/api/", "/styleguide", "/ur/styleguide"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
