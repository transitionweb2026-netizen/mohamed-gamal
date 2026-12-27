import type { MetadataRoute } from "next";
import { locales, localizeHref, type Locale } from "@/i18n/config";
import { PUBLIC_PAGES } from "@/lib/cms/registry";
import { siteOrigin } from "@/lib/cms/page";
import { getPublishedSite, getPublishedSnapshot } from "@/lib/cms/source";

/**
 * Every real route the app has, in both languages — built from the same
 * pieces that build each page's own <link rel="canonical"> (PUBLIC_PAGES in
 * lib/cms/registry.ts, and localizeHref from lib/cms/page.ts's
 * pageMetadata), so this file can never drift from what the pages
 * themselves already claim as canonical.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const snapshot = await getPublishedSnapshot();
  const sites = await Promise.all(locales.map((locale) => getPublishedSite(locale)));
  const origin = siteOrigin(sites[0]);

  // The whole website is off the record (e.g. not launched yet): no URLs to submit.
  if (!sites[0].identity.robotsIndex) return [];

  const urlFor = (locale: Locale, path: string, canonical?: string) => new URL(canonical || localizeHref(path, locale), origin).toString();

  const entries: MetadataRoute.Sitemap = [];

  for (const site of sites) {
    for (const def of PUBLIC_PAGES) {
      const path = def.path;
      const page = site.pages[def.key];
      if (!path || !page || !page.seo.index) continue;
      entries.push({ url: urlFor(site.locale, path, page.seo.canonical) });
    }
  }

  for (const locale of locales) {
    for (const service of snapshot.services) {
      entries.push({ url: urlFor(locale, `/services/${service.slug}`) });
    }
    for (const article of snapshot.articles) {
      entries.push({ url: urlFor(locale, `/articles/${article.slug}`), lastModified: article.published_on ?? undefined });
    }
    for (const video of snapshot.videos) {
      entries.push({ url: urlFor(locale, `/videos/${video.slug}`) });
    }
  }

  return entries;
}
