import type { APIRoute } from "astro";
import { absoluteUrl } from "../lib/urls";
import { getSeries, getVideos, seriesTitle } from "../lib/videos";

export const GET: APIRoute = async () => {
  const videos = await getVideos();
  const series = await getSeries();
  const lines = [
    "# codebysophy",
    "",
    "> Searchable library of Sophy’s public teaching videos. Titles, descriptions, and transcripts (where a caption file is in the build) for videos published on YouTube since June 1, 2026. Videos play on this site through official YouTube embeds.",
    "",
    "This library is not the full history of the channel.",
    "",
    "## Pages",
    `- [Home](${absoluteUrl("")})`,
    `- [Videos](${absoluteUrl("videos/")})`,
    `- [Search](${absoluteUrl("search/")})`,
    "",
    "## Series",
    ...series.map((item) => `- ${item.title}: ${item.description}`),
    "",
    "## Videos",
    ...videos.map((video) => {
      const name = seriesTitle(series, video.series);
      const extra = [video.date, name, video.topics.join(", ")].filter(Boolean).join(" · ");
      return `- [${video.title}](${absoluteUrl(`videos/${video.slug}/`)}) (${extra}) ${video.tldr}`;
    }),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
