import type { APIRoute } from "astro";
import { xmlEscape } from "../lib/format";
import { absoluteUrl } from "../lib/urls";
import { getVideos } from "../lib/videos";

export const GET: APIRoute = async () => {
  const videos = await getVideos();
  const latest = videos[0]?.date || new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: absoluteUrl(""), lastmod: latest },
    { loc: absoluteUrl("videos/"), lastmod: latest },
    { loc: absoluteUrl("search/"), lastmod: latest },
    ...videos.map((video) => ({
      loc: absoluteUrl(`videos/${video.slug}/`),
      lastmod: video.date,
    })),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${xmlEscape(url.loc)}</loc>
    <lastmod>${url.lastmod}</lastmod>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
