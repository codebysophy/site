import type { APIRoute } from "astro";
import { absoluteUrl } from "../lib/urls";
import { getSeries, getVideos, seriesTitle } from "../lib/videos";
import profile from "../data/profile.json";

export const GET: APIRoute = async () => {
  const videos = await getVideos();
  const series = await getSeries();
  const lines = [
    "# codebysophy",
    "",
    "> Searchable library of Sophia Minaya’s public teaching videos. Titles, descriptions, and transcripts for videos published on YouTube since June 1, 2026. Videos play on this site through official YouTube embeds.",
    "",
    "## Who is Sophia Minaya",
    profile.subtitle,
    "",
    ...profile.bio,
    "",
    `Job title: ${profile.jobTitle}. Works for ${profile.worksFor}. Alumni of ${profile.alumniOf}.`,
    "",
    "This library is not the full history of the channel.",
    "",
    "## Pages",
    `- [Home](${absoluteUrl("")})`,
    `- [About](${absoluteUrl("about/")})`,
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
