import type { VideoView } from "./view";

/**
 * Thumbnail: the uploaded poster, else the YouTube thumbnail. Shared by the
 * video gallery (components/video/video-gallery.tsx), the per-video page
 * (app/[lang]/videos/[slug]/page.tsx) and its VideoObject schema, so all
 * three always agree on which image represents a video.
 */
export function videoThumb(video: VideoView): { src: string; alt: string; position?: string } | null {
  if (video.poster) return video.poster;
  if (video.youtubeId) return { src: `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`, alt: video.title };
  return null;
}
