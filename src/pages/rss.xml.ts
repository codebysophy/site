import type { APIRoute } from "astro";
import { xmlEscape } from "../lib/format";
import { absoluteUrl } from "../lib/urls";
import { getVideos } from "../lib/videos";

export const GET: APIRoute = async () => {
  const videos = await getVideos();
  const items = videos
    .map((video) => {
      const when = video.publishedAt || `${video.date}T12:00:00Z`;
      return `    <item>
      <title>${xmlEscape(video.title)}</title>
      <link>${xmlEscape(absoluteUrl(`videos/${video.slug}/`))}</link>
      <guid>${xmlEscape(absoluteUrl(`videos/${video.slug}/`))}</guid>
      <pubDate>${new Date(when).toUTCString()}</pubDate>
      <description>${xmlEscape(video.tldr)}</description>
    </item>`;
    })
    .join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>codebysophy</title>
    <link>${xmlEscape(absoluteUrl(""))}</link>
    <description>Public YouTube videos from codebysophy published since June 1, 2026.</description>
${items}
  </channel>
</rss>
`;
  return new Response(body, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
