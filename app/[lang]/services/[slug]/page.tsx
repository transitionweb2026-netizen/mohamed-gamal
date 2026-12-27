import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locales, localizeHref } from "@/i18n/config";
import { pageMetadata, siteFor, siteOrigin } from "@/lib/cms/page";
import { getPublishedSnapshot } from "@/lib/cms/source";
import { breadcrumbSchema, jsonLd, serviceSchema } from "@/lib/cms/schema";
import { PageHero } from "@/components/hero/page-hero";
import { Arrow } from "@/components/ui/brand";
import { ServiceDetail } from "@/components/services/service-detail";

/** Published services are prerendered; services added later are rendered on first visit. */
export async function generateStaticParams() {
  const snapshot = await getPublishedSnapshot();
  return locales.flatMap((lang) => snapshot.services.map((s) => ({ lang, slug: s.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/services/[slug]">): Promise<Metadata> {
  const { site } = await siteFor(params);
  const { slug } = await params;
  const service = site.services.find((s) => s.slug === slug);
  if (!service) return {};
  return pageMetadata(site, undefined, `/services/${slug}`, { title: service.title, description: service.summary, image: service.image });
}

/**
 * A real, crawlable page per service. Service cards open the same content
 * (components/services/service-detail.tsx) in a popup at this address.
 */
export default async function ServicePage({ params }: PageProps<"/[lang]/services/[slug]">) {
  const { locale, site } = await siteFor(params);
  const { slug } = await params;
  const service = site.services.find((s) => s.slug === slug);
  if (!service) notFound();

  const origin = siteOrigin(site);
  const pageUrl = new URL(localizeHref(`/services/${slug}`, locale), origin).toString();
  const servicesName = site.pages.services?.name ?? "";
  const crumbs = breadcrumbSchema([
    { name: site.ui["common.home"], url: new URL(localizeHref("/", locale), origin).toString() },
    { name: servicesName, url: new URL(localizeHref("/services", locale), origin).toString() },
    { name: service.title, url: pageUrl },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(serviceSchema(service, origin, pageUrl)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbs) }} />
      <PageHero
        site={site}
        hero={{ eyebrow: servicesName, titleLead: service.title, titleAccent: "", subtitle: service.summary, image: service.image, primaryCta: null, secondaryCta: null, badges: [] }}
        crumb={service.title}
        parentCrumb={{ label: servicesName, href: "/services" }}
        compact
      />

      <section className="section bg-snow">
        <div className="container-x">
          <div className="lg mx-auto max-w-[1000px] p-2.5" data-reveal>
            <ServiceDetail service={service} />
          </div>
          {servicesName ? (
            <div className="mx-auto mt-8 max-w-[1000px]">
              <Link href={localizeHref("/services", locale)} className="link-arrow">
                <Arrow size={16} className="rotate-180" />
                {servicesName}
              </Link>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
