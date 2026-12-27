import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Clapperboard } from "lucide-react";
import { locales, localizeHref } from "@/i18n/config";
import { pageMetadata, siteFor, siteOrigin } from "@/lib/cms/page";
import { getPublishedSnapshot } from "@/lib/cms/source";
import { videoThumb } from "@/lib/cms/video";
import { breadcrumbSchema, jsonLd, videoObjectSchema } from "@/lib/cms/schema";
import { PageHero } from "@/components/hero/page-hero";
import { YouTubeIcon } from "@/components/ui/brand-icons";
import { videoLabels, youtubeChannel } from "@/components/sections/labels";

/** Published videos are prerendered; videos published later are rendered on first visit. */
export async function generateStaticParams() {
  const snapshot = await getPublishedSnapshot();
  return locales.flatMap((lang) => snapshot.videos.map((v) => ({ lang, slug: v.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/videos/[slug]">): Promise<Metadata> {
  const { site } = await siteFor(params);
  const { slug } = await params;
  const video = site.videos.find((v) => v.slug === slug);
  if (!video) return {};
  return pageMetadata(site, undefined, `/videos/${slug}`, { title: video.title, description: video.description, image: video.poster });
}

/**
 * A real, crawlable page per video — the listing (`/videos`) only ever
 * mounted the player client-side inside a modal after a click, so search
 * engines never saw it. This renders the player (or the same "coming soon"
 * state the modal shows) directly in the server HTML, plus VideoObject
 * structured data built from the same fields the gallery already uses.
 */
export default async function VideoPage({ params }: PageProps<"/[lang]/videos/[slug]">) {
  const { locale, site } = await siteFor(params);
  const { slug } = await params;
  const video = site.videos.find((v) => v.slug === slug);
  if (!video) notFound();

  const channel = youtubeChannel(site);
  const labels = videoLabels(site);
  const thumb = videoThumb(video);
  const origin = siteOrigin(site);
  const pageUrl = new URL(localizeHref(`/videos/${slug}`, locale), origin).toString();
  const schema = videoObjectSchema(video, origin, pageUrl);
  const crumbs = breadcrumbSchema([
    { name: site.ui["common.home"], url: new URL(localizeHref("/", locale), origin).toString() },
    { name: site.pages.videos?.name ?? "", url: new URL(localizeHref("/videos", locale), origin).toString() },
    { name: video.title, url: pageUrl },
  ]);

  return (
    <>
      {schema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} /> : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbs) }} />
      <PageHero
        site={site}
        hero={{ eyebrow: video.category, titleLead: video.title, titleAccent: "", subtitle: video.description, image: video.poster, primaryCta: null, secondaryCta: null, badges: [] }}
        crumb={video.title}
        parentCrumb={{ label: site.pages.videos?.name ?? "", href: "/videos" }}
        compact
      />

      <section className="section bg-snow">
        <div className="container-x">
          <div className="img-frame relative mx-auto w-full max-w-[420px] overflow-hidden rounded-[24px] bg-ink-950" style={{ aspectRatio: "9 / 16" }} data-reveal>
            {video.youtubeId ? (
              <iframe
                className="absolute inset-0 h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0&playsinline=1`}
                title={video.title}
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                loading="lazy"
              />
            ) : video.fileUrl ? (
              <video className="absolute inset-0 h-full w-full bg-ink-950 object-contain" src={video.fileUrl} poster={thumb?.src ?? undefined} controls playsInline preload="metadata">
                <track kind="captions" />
              </video>
            ) : (
              <>
                {thumb ? <Image src={thumb.src} alt="" fill loading="eager" sizes="420px" className="scale-110 object-cover blur-md" /> : null}
                <div className="absolute inset-0" style={{ background: "radial-gradient(circle at 50% 45%, rgb(0 41 51 / 0.5), rgb(0 22 28 / 0.92))" }} />
                <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
                  <div className="flex flex-col items-center">
                    <span className="icon-tile icon-tile--lg">
                      <Clapperboard size={28} aria-hidden />
                    </span>
                    <p className="mt-5 font-display text-xl font-bold">{labels.soonTitle}</p>
                    <p className="mt-2 text-sm leading-7 text-white/75">{labels.soonText}</p>
                    {channel ? (
                      <a href={channel} target="_blank" rel="noopener noreferrer" className="btn btn--aqua btn--sm mt-6">
                        <span className="btn__icon">
                          <YouTubeIcon width={15} height={15} />
                        </span>
                        {labels.visitChannel}
                      </a>
                    ) : null}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="mx-auto mt-8 max-w-[420px] text-center">
            <span className="chip chip--solid">{video.category}</span>
            <p className="mt-4 text-lg leading-8 text-ink-900/80">{video.description}</p>
          </div>
        </div>
      </section>
    </>
  );
}
