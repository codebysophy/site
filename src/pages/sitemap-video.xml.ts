import type { APIRoute } from "astro";
import { xmlEscape } from "../lib/format";
import { absoluteUrl } from "../lib/urls";
import { getVideos } from "../lib/videos";

export const GET: APIRoute = async () => {
  const videos = (await getVideos()).filter((video) => video.youtubeId);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${videos
  .map((video) => {
    const publication = video.publishedAt || video.date;
    const duration = video.durationSeconds != null ? `\n      <video:duration>${video.durationSeconds}</video:duration>` : "";
    return `  <url>
    <loc>${xmlEscape(absoluteUrl(`videos/${video.slug}/`))}</loc>
    <video:video>
      <video:thumbnail_loc>${xmlEscape(video.thumbnailWide)}</video:thumbnail_loc>
      <video:title>${xmlEscape(video.title)}</video:title>
      <video:description>${xmlEscape(video.tldr)}</video:description>
      <video:player_loc>${xmlEscape(`https://www.youtube.com/embed/${video.youtubeId}`)}</video:player_loc>${duration}
      <video:publication_date>${xmlEscape(publication)}</video:publication_date>
      <video:family_friendly>yes</video:family_friendly>
      <video:live>no</video:live>
    </video:video>
  </url>`;
  })
  .join("\n")}
</urlset>
`;
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
