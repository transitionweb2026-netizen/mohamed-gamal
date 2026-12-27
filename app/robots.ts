import type { MetadataRoute } from "next";
import { defaultLocale } from "@/i18n/config";
import { siteOrigin } from "@/lib/cms/page";
import { getPublishedSite } from "@/lib/cms/source";

/**
 * Built from the same `site_settings.robots_index` switch that gates every
 * page's own <meta name="robots">  (lib/cms/page.ts's pageMetadata), so this
 * file can never tell crawlers the opposite of what the pages themselves
 * say. /admin is disallowed as well; it also sends `noindex, nofollow` on
 * every response (next.config.ts's headers()) and is linked from nowhere on
 * the public website.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const site = await getPublishedSite(defaultLocale);
  const origin = siteOrigin(site);

  if (!site.identity.robotsIndex) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: { userAgent: "*", allow: "/", disallow: "/admin" },
    sitemap: `${origin}/sitemap.xml`,
  };
}
