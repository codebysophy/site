import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

function asDate(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function asTimestamp(value: unknown): string | undefined {
  if (value == null || value === "") return undefined;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

const videos = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/videos" }),
  schema: z.object({
    title: z.string().min(1),
    youtube_title: z.string().optional(),
    slug: z.string().min(1),
    date: z.preprocess(asDate, z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
    published_at: z.preprocess(asTimestamp, z.string().optional()),
    tldr: z.string().min(1),
    tldr_status: z.enum(["sourced", "draft", "reviewed"]).default("sourced"),
    series: z.string().nullable().optional(),
    series_day: z.number().int().nullable().optional(),
    topics: z.array(z.string()).default([]),
    platforms: z
      .object({
        youtube: z.string().optional(),
        tiktok: z.string().optional(),
        instagram: z.string().optional(),
      })
      .default({}),
    duration: z.string().nullable().optional(),
    duration_seconds: z.number().nullable().optional(),
    view_count: z.number().nullable().optional(),
    short: z.boolean().default(true),
    description: z.string().default(""),
    code_urls: z.array(z.string()).default([]),
    takeaways: z.array(z.string()).default([]),
    takeaways_status: z.enum(["placeholder", "draft", "reviewed"]).default("placeholder"),
    faq: z
      .array(z.object({ q: z.string(), a: z.string() }))
      .default([]),
    faq_status: z.enum(["placeholder", "draft", "reviewed"]).default("placeholder"),
    canonical_platform: z.enum(["youtube", "tiktok", "instagram"]).default("youtube"),
    captions_status: z
      .enum(["ok", "blocked", "none", "approved-mock", "not-fetched"])
      .default("not-fetched"),
    transcript_source: z.string().nullable().optional(),
    transcript_file: z.string().nullable().optional(),
    thumbnail_vertical: z.string().url(),
    thumbnail_wide: z.string().url(),
    source: z.string().optional(),
  }),
});

const series = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/series" }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    description: z.string(),
  }),
});

export const collections = { videos, series };
