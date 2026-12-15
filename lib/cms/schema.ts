import type { SiteView, VideoView } from "./view";
import { videoThumb } from "./video";

/**
 * JSON-LD builders for the structured data the shared layout and the
 * per-video page embed. Every field here reads real CMS content only.
 *
 * Several contact/identity fields (clinic address, working hours, email,
 * social profile links — see config/site.ts and the ⚠ PLACEHOLDER notes in
 * supabase/seed/content.sql) are still placeholders pending the doctor's
 * confirmation. The CMS renders those as blank strings or literal
 * "[[bracketed]]" text; the helpers below detect both forms and omit the
 * field entirely rather than publishing a placeholder or inventing a
 * replacement value.
 */

/** True for empty content, or content still marked "[[like this]]". */
function isPlaceholder(value: string | null | undefined): boolean {
  const v = (value ?? "").trim();
  return !v || (v.startsWith("[[") && v.endsWith("]]"));
}

/** A social link counts as real only once it points past the bare platform homepage. */
function isRealSocialUrl(href: string): boolean {
  try {
    return new URL(href).pathname.replace(/\/+$/, "").length > 0;
  } catch {
    return false;
  }
}

/** Resolves a CMS-relative path (or passes an already-absolute URL through). */
function absoluteUrl(origin: string, hrefOrUrl: string): string {
  return /^https?:\/\//i.test(hrefOrUrl) ? hrefOrUrl : new URL(hrefOrUrl, origin).toString();
}

/** Safe to drop into `<script type="application/ld+json" dangerouslySetInnerHTML>`. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * Physician structured data built from the site's real identity and contact
 * settings. Returns null only if the doctor's name itself isn't set yet.
 */
export function physicianSchema(site: SiteView, origin: string): Record<string, unknown> | null {
  const { identity, contact, socials } = site;
  if (isPlaceholder(identity.doctorName)) return null;

  const image = identity.portrait ?? identity.logo;
  const primaryPhone = contact.phones.find((p) => p.digits);
  const sameAs = socials.filter((s) => isRealSocialUrl(s.href)).map((s) => s.href);

  return {
    "@context": "https://schema.org",
    "@type": "Physician",
    "@id": `${origin}/#physician`,
    name: identity.doctorName,
    description: isPlaceholder(identity.defaultDescription) ? undefined : identity.defaultDescription,
    url: origin,
    medicalSpecialty: "Physiotherapy",
    image: image ? absoluteUrl(origin, image.src) : undefined,
    logo: identity.logo ? absoluteUrl(origin, identity.logo.src) : undefined,
    telephone: primaryPhone ? `+${primaryPhone.digits}` : undefined,
    email: isPlaceholder(contact.email) ? undefined : contact.email,
    address: isPlaceholder(contact.address) ? undefined : { "@type": "PostalAddress", streetAddress: contact.address },
    sameAs: sameAs.length ? sameAs : undefined,
  };
}

/**
 * VideoObject structured data for one video, from the same fields the video
 * gallery and player already render (components/video/video-gallery.tsx) —
 * no upload date or duration, because the content layer doesn't carry one.
 */
export function videoObjectSchema(video: VideoView, origin: string, pageUrl: string): Record<string, unknown> {
  const thumb = videoThumb(video);
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    url: pageUrl,
    name: video.title,
    description: isPlaceholder(video.description) ? video.title : video.description,
    thumbnailUrl: thumb ? [absoluteUrl(origin, thumb.src)] : undefined,
    embedUrl: video.youtubeId ? `https://www.youtube-nocookie.com/embed/${video.youtubeId}` : undefined,
    contentUrl: !video.youtubeId && video.fileUrl ? absoluteUrl(origin, video.fileUrl) : undefined,
    publisher: { "@id": `${origin}/#physician` },
  };
}
