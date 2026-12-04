/**
 * Pure helpers for YouTube ingest. No network. Covered by scripts/youtube.test.mjs.
 */

export const CHANNEL_ID = "UC6qxI-323FZlQfG_r4cLmVA";
export const UPLOADS_PLAYLIST = "UU6qxI-323FZlQfG_r4cLmVA";
/** Pacific calendar date. Videos on or after this day are in the launch library. */
export const CUTOFF_DATE = "2026-06-01";

const MONTHS = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const DAY_WORDS = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
};

/**
 * Confirmed YouTube ids for "Explaining DSA to you like a toddler"
 * from CBS-SITE-7. Day numbers are not implied by this map.
 */
export const DSA_SERIES_IDS = new Set([
  "Yqjopym6QaI",
  "cnMjUcAJ3fw",
  "_eIUEy_QVVo",
  "w6bbOI-ZO4I",
  "g2oKDcQ2lP0",
  "z2gWp0D7Tis",
]);

export const SLUG_OVERRIDES = {
  cnMjUcAJ3fw: "two-pointers",
  Yqjopym6QaI: "arraylist",
  "_eIUEy_QVVo": "sliding-window",
  "w6bbOI-ZO4I": "hashmaps",
  g2oKDcQ2lP0: "cyclic-sort",
  z2gWp0D7Tis: "interview-patterns",
};

const TOPIC_RULES = [
  [
    "dsa",
    /\b(array\s?list|hash\s?maps?|two pointers|sliding window|binary search|leetcode|cyclic sort|merge intervals|data structures?|algorithms?|stacks?|queues?|big-o|coding interview|system design)\b/i,
  ],
  ["java", /\bjava\b|\bspring boot\b/i],
  [
    "career",
    /\b(career|resum[eé]|hired|hiring|internship|networking|goldman|degree|engineer(?:ing)? student)\b/i,
  ],
  ["ai", /\b(a\.?i\.?|llm|chatgpt|software spec)\b/i],
  ["hardware", /\b(raspberry|electronics|leds?|circuit)\b/i],
];

export function parseDisplayDate(text) {
  if (!text) return null;
  const match = String(text).match(/([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})/);
  if (!match) return null;
  const month = MONTHS[match[1].slice(0, 3).toLowerCase()];
  if (!month) return null;
  const day = Number(match[2]);
  const year = Number(match[3]);
  if (day < 1 || day > 31) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function calendarDateInPT(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(date);
}

export function displayTitle(full) {
  return String(full || "")
    .replace(/\s+#[^\s#]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const SLUG_STOP = new Set([
  "the",
  "a",
  "an",
  "to",
  "for",
  "you",
  "your",
  "in",
  "of",
  "and",
  "with",
  "from",
  "this",
  "that",
  "it",
  "is",
  "on",
  "at",
  "how",
  "why",
  "what",
  "when",
  "before",
  "or",
]);

export function slugifyTitle(title) {
  const words = displayTitle(title)
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const kept = words.filter((word) => !SLUG_STOP.has(word));
  const chosen = (kept.length ? kept : words).slice(0, 6);
  return chosen.join("-") || "video";
}

export function topicsFor(text) {
  const found = [];
  for (const [topic, pattern] of TOPIC_RULES) {
    if (pattern.test(text)) found.push(topic);
  }
  return found;
}

function dayNumberFrom(raw) {
  if (!raw) return null;
  if (/^\d+$/.test(raw)) return Number(raw);
  return DAY_WORDS[raw.toLowerCase()] ?? null;
}

/**
 * Series and day number come from the video's own words, plus the
 * confirmed DSA id list. "Day 3 of Techmas" must not become a DSA day.
 */
export function classifySeries({ id, title, description, transcriptText }) {
  const blob = [title, description, transcriptText].filter(Boolean).join("\n");
  const techmas = blob.match(/\bday\s+([0-9]{1,2}|[a-z]+)\s+of\s+techmas\b/i);
  if (techmas || /\btechmas\b/i.test(blob)) {
    return {
      series: "techmas",
      seriesDay: techmas ? dayNumberFrom(techmas[1]) : null,
    };
  }
  const toddler = blob.match(
    /\bday\s+([0-9]{1,2}|[a-z]+)\s+of\s+explaining\b/i,
  );
  if (toddler || DSA_SERIES_IDS.has(id) || /like a toddler/i.test(blob)) {
    return {
      series: "dsa-toddler",
      seriesDay: toddler ? dayNumberFrom(toddler[1]) : null,
    };
  }
  return { series: null, seriesDay: null };
}

export function isoDuration(seconds) {
  if (seconds == null || Number.isNaN(Number(seconds))) return null;
  const total = Math.max(0, Math.round(Number(seconds)));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  let out = "PT";
  if (hours) out += `${hours}H`;
  if (minutes) out += `${minutes}M`;
  if (secs || (!hours && !minutes)) out += `${secs}S`;
  return out;
}

export function parseWatchPage(html) {
  const og = html.match(/<meta property="og:title" content="([^"]*)"/);
  const title = og
    ? decodeHtml(og[1])
    : (html.match(/<title>([^<]*)<\/title>/) || [])[1]?.replace(/ - YouTube$/, "") || "";
  const dateText = (html.match(/"publishDate":\{"simpleText":"([^"]+)"\}/) || [])[1] || null;
  const viewsRaw = (html.match(/"originalViewCount":"(\d+)"/) || [])[1] || null;
  const description = extractJsonString(html, '"attributedDescriptionBodyText":{"content":');
  const cleanedDescription =
    !description || /no description has been added/i.test(description) ? "" : description.trim();
  return {
    title: decodeHtml(title).trim(),
    date: parseDisplayDate(dateText),
    dateText,
    viewCount: viewsRaw ? Number(viewsRaw) : null,
    description: cleanedDescription,
  };
}

export function parseRss(xml) {
  const videos = [];
  for (const block of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const entry = block[1];
    const id = (entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
    if (!id) continue;
    const title = decodeXml((entry.match(/<title>([^<]*)<\/title>/) || [])[1] || "");
    const published = (entry.match(/<published>([^<]+)<\/published>/) || [])[1] || null;
    const description = decodeXml(
      (entry.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || "",
    );
    const views = (entry.match(/<media:statistics views="(\d+)"/) || [])[1] || null;
    const link = (entry.match(/<link rel="alternate"[^>]*href="([^"]+)"/) || [])[1] || "";
    videos.push({
      id,
      title,
      publishedAt: published,
      date: calendarDateInPT(published),
      description: description.trim(),
      viewCount: views ? Number(views) : null,
      isShort: link.includes("/shorts/"),
    });
  }
  return videos;
}

export function extractJsonString(html, marker) {
  const start = html.indexOf(marker);
  if (start < 0) return "";
  let i = start + marker.length;
  if (html[i] !== '"') return "";
  i += 1;
  let raw = "";
  while (i < html.length) {
    const char = html[i];
    if (char === "\\") {
      raw += char + (html[i + 1] || "");
      i += 2;
      continue;
    }
    if (char === '"') break;
    raw += char;
    i += 1;
  }
  try {
    return JSON.parse(`"${raw}"`);
  } catch {
    return "";
  }
}

export function decodeHtml(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export function decodeXml(value) {
  return decodeHtml(value);
}

export function firstSentences(text, max = 420) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max);
  const stop = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("! "), slice.lastIndexOf("? "));
  if (stop > 80) return slice.slice(0, stop + 1).trim();
  return `${slice.trim()}…`;
}

export function githubUrls(text) {
  const urls = new Set();
  for (const match of String(text || "").matchAll(/https?:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/g)) {
    urls.add(match[0].replace(/[).,]+$/, ""));
  }
  return [...urls];
}

export function sourcedTldr({ title, description, transcript }) {
  const fromDescription = firstSentences(description);
  if (fromDescription && !/^#/.test(fromDescription)) {
    return { tldr: fromDescription, tldr_status: "sourced" };
  }
  const line = transcript?.[0]?.text?.trim();
  if (line) return { tldr: line, tldr_status: "sourced" };
  const display = displayTitle(title);
  return { tldr: display, tldr_status: "sourced" };
}
