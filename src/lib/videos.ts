import { getCollection, type CollectionEntry } from "astro:content";

export interface Segment {
  start: number;
  text: string;
}

export interface Video {
  slug: string;
  title: string;
  youtubeTitle: string;
  date: string;
  publishedAt: string | null;
  tldr: string;
  tldrStatus: "sourced" | "draft" | "reviewed";
  series: string | null;
  seriesDay: number | null;
  topics: string[];
  youtubeId: string | null;
  tiktok: string | null;
  instagram: string | null;
  duration: string | null;
  durationSeconds: number | null;
  viewCount: number | null;
  short: boolean;
  description: string;
  codeUrls: string[];
  takeaways: string[];
  takeawaysStatus: "placeholder" | "draft" | "reviewed";
  faq: { q: string; a: string }[];
  faqStatus: "placeholder" | "draft" | "reviewed";
  canonicalPlatform: "youtube" | "tiktok" | "instagram";
  captionsStatus: "ok" | "blocked" | "none" | "approved-mock" | "not-fetched";
  transcriptSource: string | null;
  thumbnailVertical: string;
  thumbnailWide: string;
  transcript: Segment[];
  recent: boolean;
}

export interface Series {
  slug: string;
  title: string;
  description: string;
}

const transcripts = import.meta.glob<SegmentFile>("../data/transcripts/*.json", {
  eager: true,
  import: "default",
});

interface SegmentFile {
  segments?: Segment[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

function transcriptFor(file: string | null | undefined): Segment[] {
  if (!file) return [];
  const match = Object.entries(transcripts).find(([key]) => key.endsWith(`/${file}`));
  return match?.[1].segments ?? [];
}

function isRecent(date: string, now = Date.now()): boolean {
  const then = new Date(`${date}T12:00:00Z`).getTime();
  return now - then <= 30 * DAY_MS && now >= then;
}

function fromEntry(entry: CollectionEntry<"videos">): Video {
  const data = entry.data;
  return {
    slug: data.slug,
    title: data.title,
    youtubeTitle: data.youtube_title || data.title,
    date: data.date,
    publishedAt: data.published_at ?? null,
    tldr: data.tldr,
    tldrStatus: data.tldr_status,
    series: data.series ?? null,
    seriesDay: data.series_day ?? null,
    topics: data.topics,
    youtubeId: data.platforms.youtube ?? null,
    tiktok: data.platforms.tiktok ?? null,
    instagram: data.platforms.instagram ?? null,
    duration: data.duration ?? null,
    durationSeconds: data.duration_seconds ?? null,
    viewCount: data.view_count ?? null,
    short: data.short,
    description: data.description,
    codeUrls: data.code_urls,
    takeaways: data.takeaways,
    takeawaysStatus: data.takeaways_status,
    faq: data.faq,
    faqStatus: data.faq_status,
    canonicalPlatform: data.canonical_platform,
    captionsStatus: data.captions_status,
    transcriptSource: data.transcript_source ?? null,
    thumbnailVertical: data.thumbnail_vertical,
    thumbnailWide: data.thumbnail_wide,
    transcript: transcriptFor(data.transcript_file),
    recent: isRecent(data.date),
  };
}

export async function getVideos(): Promise<Video[]> {
  const entries = await getCollection("videos");
  return entries
    .map(fromEntry)
    .sort((a, b) => {
      const left = b.publishedAt || `${b.date}T00:00:00Z`;
      const right = a.publishedAt || `${a.date}T00:00:00Z`;
      return left.localeCompare(right) || a.title.localeCompare(b.title);
    });
}

export async function getSeries(): Promise<Series[]> {
  const entries = await getCollection("series");
  return entries
    .map((entry) => ({
      slug: entry.data.slug,
      title: entry.data.title,
      description: entry.data.description,
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function seriesTitle(series: Series[], slug: string | null): string | null {
  if (!slug) return null;
  return series.find((item) => item.slug === slug)?.title ?? slug;
}

export function relatedVideos(videos: Video[], current: Video, count = 3): Video[] {
  const currentTime = Date.parse(current.date);
  const sameSeries = videos
    .filter((video) => video.slug !== current.slug && current.series && video.series === current.series)
    .sort(
      (a, b) =>
        Math.abs(Date.parse(a.date) - currentTime) - Math.abs(Date.parse(b.date) - currentTime),
    );
  if (sameSeries.length >= count) return sameSeries.slice(0, count);
  const sameTopic = videos
    .filter(
      (video) =>
        video.slug !== current.slug &&
        !sameSeries.includes(video) &&
        video.topics.some((topic) => current.topics.includes(topic)),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  return [...sameSeries, ...sameTopic].slice(0, count);
}

export function topicLabel(topic: string): string {
  if (topic === "dsa") return "DSA";
  if (topic === "ai") return "AI";
  return topic.slice(0, 1).toUpperCase() + topic.slice(1);
}

export const TOPIC_ORDER = ["dsa", "java", "career", "ai", "hardware"];

export function orderedTopics(videos: Video[]): string[] {
  const present = new Set(videos.flatMap((video) => video.topics));
  const known = TOPIC_ORDER.filter((topic) => present.has(topic));
  const rest = [...present].filter((topic) => !TOPIC_ORDER.includes(topic)).sort();
  return [...known, ...rest];
}
