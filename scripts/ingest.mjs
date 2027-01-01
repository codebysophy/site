#!/usr/bin/env node
/**
 * Ingest public YouTube metadata (and captions when a download works)
 * for channel UC6qxI-323FZlQfG_r4cLmVA.
 *
 * Order:
 *   1. YouTube Data API v3 when YOUTUBE_API_KEY is set.
 *   2. Otherwise the public RSS feed (latest ~15) plus yt-dlp's flat
 *      playlist for ids, then each watch page for the publish date,
 *      description, and view count.
 *
 * Captions: Supadata when SUPADATA_API_KEY is set, then yt-dlp
 * auto-captions, then the Shorts page timedtext URL. Neither downloads
 * video files. Datacenter IPs are often bot-blocked; a failed caption
 * fetch keeps any transcript already committed. Day 3 (cnMjUcAJ3fw)
 * falls back to the approved mock's cleaned captions.
 *
 * Supadata is cached in src/data/transcripts. A daily run fetches only
 * videos that have no transcript yet. `--backfill` refetches up to
 * `--max-transcripts` (default 40) videos whose cache is not already
 * source "supadata". A missing key skips the API and does not fail.
 *
 * Re-runs preserve slugs and any takeaways/FAQ marked draft or reviewed.
 */
import { execFile } from "node:child_process";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { stringify as stringifyYaml } from "yaml";
import { day3Draft } from "./editorial/cnMjUcAJ3fw.mjs";
import { fetchSupadataTranscript, shouldFetchTranscript } from "./supadata.mjs";
import {
  CHANNEL_ID,
  CUTOFF_DATE,
  SLUG_OVERRIDES,
  UPLOADS_PLAYLIST,
  classifySeries,
  displayTitle,
  firstSentences,
  githubUrls,
  isoDuration,
  parseRss,
  parseWatchPage,
  slugifyTitle,
  sourcedTldr,
  topicsFor,
} from "./youtube.mjs";

const execFileAsync = promisify(execFile);
const root = path.resolve(import.meta.dirname, "..");
const dataDir = path.join(root, "src/data");
const videoDir = path.join(root, "src/content/videos");
const seriesDir = path.join(root, "src/content/series");
const transcriptDir = path.join(root, "src/data/transcripts");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const args = new Set(process.argv.slice(2));
const limit = (() => {
  const flag = process.argv.find((arg) => arg.startsWith("--limit="));
  return flag ? Number(flag.slice("--limit=".length)) : Infinity;
})();

async function main() {
  await mkdir(dataDir, { recursive: true });
  await mkdir(videoDir, { recursive: true });
  await mkdir(seriesDir, { recursive: true });
  await mkdir(transcriptDir, { recursive: true });

  const previous = await readPrevious();
  const apiKey = process.env.YOUTUBE_API_KEY || "";
  let records;
  try {
    records = apiKey ? await ingestWithApi(apiKey) : await ingestWithPublicSources();
  } catch (error) {
    if (previous.videos.length) {
      console.warn(`Ingest failed (${error.message}). Keeping the committed catalog.`);
      process.exit(0);
    }
    throw error;
  }

  if (previous.videos.length > 10 && records.length < previous.videos.length * 0.5) {
    console.error(
      `Refusing to shrink the catalog from ${previous.videos.length} to ${records.length}.`,
    );
    process.exit(1);
  }

  const slugs = { ...previous.slugs };
  const used = new Set(Object.values(slugs));
  const videos = [];
  for (const record of records) {
    const slug = assignSlug(record, slugs, used);
    const prior = previous.bySlug.get(slug) || previous.byId.get(record.id);
    const video = mergeRecord(record, prior, slug);
    videos.push(video);
    slugs[record.id] = slug;
  }

  videos.sort((a, b) => {
    const left = b.published_at || `${b.date}T00:00:00Z`;
    const right = a.published_at || `${a.date}T00:00:00Z`;
    return left.localeCompare(right) || a.slug.localeCompare(b.slug);
  });
  await writeCatalog(videos, slugs);
  console.log(`Wrote ${videos.length} videos (since ${CUTOFF_DATE}).`);
}

async function ingestWithApi(key) {
  console.log("Listing uploads with the YouTube Data API.");
  const ids = [];
  let pageToken = "";
  while (ids.length < limit) {
    const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    url.searchParams.set("part", "contentDetails");
    url.searchParams.set("playlistId", UPLOADS_PLAYLIST);
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("key", key);
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const data = await fetchJson(url);
    for (const item of data.items || []) {
      const id = item.contentDetails?.videoId;
      const published = item.contentDetails?.videoPublishedAt;
      if (id) ids.push({ id, publishedAt: published || null });
    }
    pageToken = data.nextPageToken || "";
    if (!pageToken) break;
  }

  const videos = [];
  for (let i = 0; i < ids.length && videos.length < limit; i += 50) {
    const batch = ids.slice(i, i + 50);
    const url = new URL("https://www.googleapis.com/youtube/v3/videos");
    url.searchParams.set("part", "snippet,contentDetails,statistics");
    url.searchParams.set("id", batch.map((item) => item.id).join(","));
    url.searchParams.set("key", key);
    const data = await fetchJson(url);
    for (const item of data.items || []) {
      const publishedAt = item.snippet?.publishedAt;
      const date = publishedAt
        ? new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Los_Angeles",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(new Date(publishedAt))
        : null;
      if (!date || date < CUTOFF_DATE) continue;
      const durationSeconds = parseIsoDuration(item.contentDetails?.duration);
      videos.push({
        id: item.id,
        youtubeTitle: item.snippet?.title || item.id,
        description: (item.snippet?.description || "").trim(),
        date,
        publishedAt,
        viewCount: item.statistics?.viewCount ? Number(item.statistics.viewCount) : null,
        durationSeconds,
        isShort: durationSeconds != null && durationSeconds <= 180,
        source: "youtube-data-api",
      });
    }
  }
  videos.sort((a, b) => b.date.localeCompare(a.date));
  console.log(`API returned ${videos.length} videos on or after ${CUTOFF_DATE}.`);
  return attachCaptions(videos);
}

async function ingestWithPublicSources() {
  console.log("No YOUTUBE_API_KEY. Using RSS + yt-dlp flat playlist + watch pages.");
  const rss = await fetchRss();
  const rssById = new Map(rss.map((video) => [video.id, video]));
  const flat = await fetchFlatPlaylist();
  console.log(`Flat playlist has ${flat.length} uploads. RSS has ${rss.length}.`);

  const selected = [];
  const queue = flat.length ? flat : rss.map((video) => ({
    id: video.id,
    title: video.title,
    duration: null,
    viewCount: video.viewCount,
  }));

  let older = 0;
  for (const item of queue) {
    if (selected.length >= limit) break;
    const fromRss = rssById.get(item.id);
    let watch = null;
    if (!fromRss?.date) {
      watch = await fetchWatch(item.id);
    }
    const date = fromRss?.date || watch?.date;
    if (!date) {
      console.warn(`  skip ${item.id}: no publish date`);
      continue;
    }
    if (date < CUTOFF_DATE) {
      older += 1;
      if (older >= 1) {
        console.log(`Reached ${date}, before ${CUTOFF_DATE}. Stopping.`);
        break;
      }
    }
    const description = watch?.description || fromRss?.description || "";
    const viewCount = watch?.viewCount ?? fromRss?.viewCount ?? item.viewCount ?? null;
    const youtubeTitle = watch?.title || fromRss?.title || item.title || item.id;
    selected.push({
      id: item.id,
      youtubeTitle,
      description,
      date,
      publishedAt: fromRss?.publishedAt || null,
      viewCount,
      durationSeconds: item.duration ?? null,
      isShort: fromRss?.isShort || (item.duration != null && item.duration <= 180),
      source: fromRss ? "rss+watch" : "watch-page",
    });
    if (selected.length % 10 === 0) console.log(`  dated ${selected.length} videos…`);
  }
  console.log(`Selected ${selected.length} videos on or after ${CUTOFF_DATE}.`);
  return attachCaptions(selected);
}

let captionTransportBlocked = false;

async function attachCaptions(videos) {
  const apiKey = process.env.SUPADATA_API_KEY || "";
  const backfill = args.has("--backfill");
  const maxFlag = process.argv.find((arg) => arg.startsWith("--max-transcripts="));
  const max = maxFlag ? Number(maxFlag.slice("--max-transcripts=".length)) : 40;
  const cache = await loadTranscriptCache();
  let calls = 0;
  if (!apiKey) {
    console.log("SUPADATA_API_KEY is not set. Skipping transcript fetch and keeping saved captions.");
  } else if (backfill) {
    console.log(`Supadata backfill, at most ${max} videos that are not already cached.`);
  } else {
    console.log("Supadata will fetch transcripts only for videos that do not have one yet.");
  }

  const probe = await probeCaptionTransport(videos[0]?.id);
  captionTransportBlocked = probe.blocked;
  if (probe.blocked) {
    console.warn(
      "Caption download is blocked from this network (YouTube bot check). " +
        "Existing transcripts are kept. Day 3 uses the approved mock captions.",
    );
  }
  for (const video of videos) {
    const cached = cache.get(video.id) || null;
    if (cached?.source === "supadata" && cached.segments?.length) {
      video.segments = cached.segments;
      video.captions_status = "ok";
      video.transcript_source = "supadata";
      continue;
    }
    if (shouldFetchTranscript({ apiKey, backfill, cached, calls, max })) {
      calls += 1;
      try {
        const result = await fetchSupadataTranscript(video.id, apiKey);
        if (result?.segments?.length) {
          video.segments = result.segments;
          video.captions_status = "ok";
          video.transcript_source = "supadata";
          console.log(`  transcript ${video.id} via Supadata (${result.mode}, ${result.segments.length} lines)`);
          continue;
        }
        console.warn(`  Supadata returned no timed transcript for ${video.id}`);
      } catch (error) {
        console.warn(`  Supadata failed for ${video.id}: ${error.message}`);
      }
    }
    video.segments = [];
    video.captions_status = captionTransportBlocked ? "blocked" : "none";
    video.transcript_source = null;
    if (!captionTransportBlocked) {
      const segments = await downloadCaptions(video.id);
      if (segments?.length) {
        video.segments = segments;
        video.captions_status = "ok";
        video.transcript_source = "youtube-captions";
      }
    }
    if (!video.segments.length && video.id === "cnMjUcAJ3fw") {
      video.segments = day3Draft.segments.map((segment) => ({ ...segment }));
      video.captions_status = day3Draft.captions_status;
      video.transcript_source = day3Draft.transcript_source;
    }
  }
  return videos;
}

async function loadTranscriptCache() {
  const map = new Map();
  let names = [];
  try {
    names = await readdir(transcriptDir);
  } catch {
    return map;
  }
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    const data = JSON.parse(await readFile(path.join(transcriptDir, name), "utf8"));
    if (data.youtube) map.set(data.youtube, data);
  }
  return map;
}

async function probeCaptionTransport(id) {
  if (!id || args.has("--skip-captions")) return { blocked: true };
  const ytdlp = await ytdlpAvailable();
  if (!ytdlp) return { blocked: true };
  try {
    const { stdout, stderr } = await execFileAsync(
      ytdlp,
      [
        "--js-runtimes",
        "node",
        "--skip-download",
        "--print",
        "%(id)s",
        "--no-playlist",
        `https://www.youtube.com/watch?v=${id}`,
      ],
      { timeout: 25000, maxBuffer: 1024 * 1024 },
    );
    const text = `${stdout}\n${stderr}`;
    if (/not a bot|Sign in to confirm/i.test(text) && !stdout.trim()) return { blocked: true };
    return { blocked: false };
  } catch (error) {
    const text = `${error.stdout || ""}\n${error.stderr || ""}\n${error.message}`;
    if (/not a bot|Sign in to confirm/i.test(text)) return { blocked: true };
    return { blocked: true };
  }
}

async function downloadCaptions(id) {
  const dir = path.join(root, "tmp/captions");
  await mkdir(dir, { recursive: true });
  const ytdlp = await ytdlpAvailable();
  if (!ytdlp) return null;
  try {
    await execFileAsync(
      ytdlp,
      [
        "--js-runtimes",
        "node",
        "--skip-download",
        "--write-auto-subs",
        "--write-subs",
        "--sub-langs",
        "en.*",
        "--sub-format",
        "vtt",
        "--no-playlist",
        "-o",
        path.join(dir, "%(id)s"),
        `https://www.youtube.com/watch?v=${id}`,
      ],
      { timeout: 40000, maxBuffer: 4 * 1024 * 1024 },
    );
  } catch {
    return null;
  }
  const files = await readdir(dir);
  const vttName = files.find((name) => name.startsWith(id) && name.endsWith(".vtt"));
  if (!vttName) return null;
  const vtt = await readFile(path.join(dir, vttName), "utf8");
  return cleanVtt(vtt);
}

export function cleanVtt(vtt) {
  const cues = [];
  const blocks = vtt.replace(/\r/g, "").split(/\n\n+/);
  for (const block of blocks) {
    const lines = block.split("\n").filter((line) => line && !line.startsWith("WEBVTT") && !line.startsWith("NOTE"));
    const time = lines.find((line) => line.includes("-->"));
    if (!time) continue;
    const start = vttTimestamp(time.split("-->")[0]);
    if (start == null) continue;
    const text = lines
      .filter((line) => !line.includes("-->") && !/^\d+$/.test(line))
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!text || /^\[(music|applause)\]$/i.test(text)) continue;
    const previous = cues[cues.length - 1];
    if (previous && (text === previous.text || text.startsWith(previous.text) || previous.text.startsWith(text))) {
      if (text.length >= previous.text.length) {
        previous.text = text;
        previous.start = start;
      }
      continue;
    }
    cues.push({ start, text });
  }
  return cues;
}

function vttTimestamp(value) {
  const match = String(value).trim().match(/(?:(\d+):)?(\d+):(\d+)(?:[.,]\d+)?/);
  if (!match) return null;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  return hours * 3600 + minutes * 60 + seconds;
}

function parseIsoDuration(value) {
  if (!value) return null;
  const match = value.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return null;
  return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
}

async function fetchFlatPlaylist() {
  const ytdlp = await ytdlpAvailable();
  if (!ytdlp) {
    console.warn("yt-dlp is not installed. Falling back to the RSS feed only.");
    return [];
  }
  const { stdout } = await execFileAsync(
    ytdlp,
    [
      "--flat-playlist",
      "--dump-single-json",
      `https://www.youtube.com/playlist?list=${UPLOADS_PLAYLIST}`,
    ],
    { timeout: 120000, maxBuffer: 64 * 1024 * 1024 },
  );
  const data = JSON.parse(stdout);
  return (data.entries || [])
    .filter((entry) => entry?.id)
    .map((entry) => ({
      id: entry.id,
      title: entry.title || "",
      duration: Number.isFinite(entry.duration) ? entry.duration : null,
      viewCount: Number.isFinite(entry.view_count) ? entry.view_count : null,
    }));
}

async function fetchRss() {
  const response = await fetch(
    `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`,
    { headers: { "User-Agent": UA } },
  );
  if (!response.ok) throw new Error(`RSS ${response.status}`);
  return parseRss(await response.text());
}

async function fetchWatch(id) {
  const url = `https://www.youtube.com/watch?v=${id}`;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" },
      });
      if (!response.ok) throw new Error(`watch ${id} ${response.status}`);
      const html = await response.text();
      return parseWatchPage(html);
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
    }
  }
  console.warn(`  watch page failed for ${id}: ${lastError.message}`);
  return null;
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`YouTube API ${response.status}: ${body.slice(0, 240)}`);
  }
  return response.json();
}

let ytdlpPath;
async function ytdlpAvailable() {
  if (ytdlpPath !== undefined) return ytdlpPath;
  const candidate = process.env.YT_DLP || "yt-dlp";
  try {
    await execFileAsync(candidate, ["--version"], { timeout: 10000 });
    ytdlpPath = candidate;
  } catch {
    ytdlpPath = null;
  }
  return ytdlpPath;
}

function assignSlug(record, slugs, used) {
  if (slugs[record.id]) return slugs[record.id];
  let slug = SLUG_OVERRIDES[record.id] || slugifyTitle(record.youtubeTitle);
  if (!slug) slug = record.id.toLowerCase();
  const base = slug;
  let n = 2;
  while (used.has(slug)) {
    slug = `${base}-${n}`;
    n += 1;
  }
  used.add(slug);
  return slug;
}

function mergeRecord(record, prior, slug) {
  const transcriptText = (record.segments || []).map((segment) => segment.text).join(" ");
  const display = displayTitle(record.youtubeTitle) || record.youtubeTitle;
  const { series, seriesDay } = classifySeries({
    id: record.id,
    title: display,
    description: record.description,
    transcriptText,
  });
  const topics = topicsFor(`${record.youtubeTitle}\n${record.description}\n${transcriptText}`);
  const sourced = sourcedTldr({
    title: display,
    description: record.description,
    transcript: record.segments,
  });

  let tldr = sourced.tldr;
  let tldr_status = sourced.tldr_status;
  let takeaways = [];
  let takeaways_status = "placeholder";
  let faq = [];
  let faq_status = "placeholder";
  let segments = record.segments || [];
  let captions_status = record.captions_status;
  let transcript_source = record.transcript_source;

  if (record.id === "cnMjUcAJ3fw" && transcript_source === "approved-mock-captions") {
    tldr = day3Draft.tldr;
    tldr_status = day3Draft.tldr_status;
    takeaways = day3Draft.takeaways;
    takeaways_status = day3Draft.takeaways_status;
    faq = day3Draft.faq;
    faq_status = day3Draft.faq_status;
  }

  if (prior) {
    if (prior.tldr_status === "draft" || prior.tldr_status === "reviewed") {
      tldr = prior.tldr;
      tldr_status = prior.tldr_status;
    }
    if (prior.takeaways_status === "draft" || prior.takeaways_status === "reviewed") {
      takeaways = prior.takeaways;
      takeaways_status = prior.takeaways_status;
    }
    if (prior.faq_status === "draft" || prior.faq_status === "reviewed") {
      faq = prior.faq;
      faq_status = prior.faq_status;
    }
    if (prior.transcript_source === "reviewed" && prior.segments?.length) {
      segments = prior.segments;
      captions_status = prior.captions_status;
      transcript_source = prior.transcript_source;
    } else if (!segments.length && prior.segments?.length) {
      segments = prior.segments;
      captions_status = prior.captions_status;
      transcript_source = prior.transcript_source;
    }
  }

  return {
    slug,
    title: display,
    youtube_title: record.youtubeTitle,
    date: record.date,
    published_at: record.publishedAt,
    tldr,
    tldr_status,
    series,
    series_day: seriesDay,
    topics,
    platforms: { youtube: record.id },
    duration: isoDuration(record.durationSeconds),
    duration_seconds: record.durationSeconds,
    view_count: record.viewCount,
    short: Boolean(record.isShort),
    description: record.description || "",
    code_urls: githubUrls(record.description),
    takeaways,
    takeaways_status,
    faq,
    faq_status,
    canonical_platform: "youtube",
    captions_status,
    transcript_source,
    transcript_file: segments.length ? `${slug}.json` : null,
    segments,
    thumbnail_vertical: `https://i.ytimg.com/vi/${record.id}/oar2.jpg`,
    thumbnail_wide: `https://i.ytimg.com/vi/${record.id}/maxresdefault.jpg`,
    source: record.source,
  };
}

async function readPrevious() {
  const bySlug = new Map();
  const byId = new Map();
  const slugs = {};
  let videos = [];
  try {
    const catalog = JSON.parse(await readFile(path.join(dataDir, "catalog.json"), "utf8"));
    videos = catalog.videos || [];
  } catch {
    videos = [];
  }
  try {
    Object.assign(slugs, JSON.parse(await readFile(path.join(dataDir, "slugs.json"), "utf8")));
  } catch {
    /* first run */
  }
  for (const video of videos) {
    video.segments = await loadTranscript(video.slug);
    bySlug.set(video.slug, video);
    if (video.platforms?.youtube) {
      byId.set(video.platforms.youtube, video);
      slugs[video.platforms.youtube] = video.slug;
    }
  }
  return { videos, bySlug, byId, slugs };
}

async function loadTranscript(slug) {
  try {
    const data = JSON.parse(await readFile(path.join(transcriptDir, `${slug}.json`), "utf8"));
    return data.segments || [];
  } catch {
    return [];
  }
}

async function writeCatalog(videos, slugs) {
  const publicVideos = videos.map(({ segments, ...video }) => video);
  await writeFile(
    path.join(dataDir, "catalog.json"),
    `${JSON.stringify({ generated_at: new Date().toISOString(), cutoff: CUTOFF_DATE, channel_id: CHANNEL_ID, videos: publicVideos }, null, 2)}\n`,
  );
  await writeFile(path.join(dataDir, "slugs.json"), `${JSON.stringify(slugs, null, 2)}\n`);

  const keepTranscripts = new Set();
  const keepMarkdown = new Set();
  for (const video of videos) {
    keepMarkdown.add(`${video.slug}.md`);
    if (video.segments?.length) {
      keepTranscripts.add(`${video.slug}.json`);
      await writeFile(
        path.join(transcriptDir, `${video.slug}.json`),
        `${JSON.stringify({ slug: video.slug, youtube: video.platforms.youtube, source: video.transcript_source, segments: video.segments }, null, 2)}\n`,
      );
    }
    const frontmatter = omitNulls({ ...video });
    delete frontmatter.segments;
    const body = videoBody(video);
    const yaml = stringifyYaml(frontmatter).trimEnd();
    await writeFile(path.join(videoDir, `${video.slug}.md`), `---\n${yaml}\n---\n\n${body}\n`);
  }

  await deleteStrays(videoDir, keepMarkdown);
  await deleteStrays(transcriptDir, keepTranscripts);
  await writeSeries(videos);
}

function omitNulls(video) {
  const out = {};
  for (const [key, value] of Object.entries(video)) {
    if (value != null) out[key] = value;
  }
  return out;
}

function videoBody(video) {
  const lines = [];
  if (video.tldr_status === "draft") {
    lines.push("Teaching summary below is a draft for review.");
    lines.push("");
  }
  lines.push(video.tldr);
  return lines.join("\n");
}

async function writeSeries(videos) {
  const groups = new Map();
  for (const video of videos) {
    if (!video.series) continue;
    if (!groups.has(video.series)) groups.set(video.series, []);
    groups.get(video.series).push(video);
  }
  const presets = {
    "dsa-toddler": {
      title: "Explaining DSA to you like a toddler",
      description:
        "From the Day 3 caption: “explaining data structures and algorithms to you like a toddler until you pass your technical interview.”",
    },
    techmas: {
      title: "Techmas",
    },
  };
  for (const [slug, list] of groups) {
    const file = path.join(seriesDir, `${slug}.md`);
    try {
      await readFile(file, "utf8");
      continue;
    } catch {
      /* create */
    }
    const preset = presets[slug] || { title: slug };
    const welcome = list
      .map((video) => video.description.replace(/\s+/g, " "))
      .find((text) => /welcome to techmas/i.test(text));
    const welcomeSentence = welcome?.match(/Welcome to Techmas[^.]*\.(?:\s+[^.]*\.)?/)?.[0];
    const quoted = list.map((video) => video.description).find(Boolean);
    const description =
      preset.description ||
      welcomeSentence ||
      (quoted ? firstSentences(quoted, 320) : list[0]?.title || slug);
    const frontmatter = {
      title: preset.title,
      slug,
      description,
    };
    await writeFile(
      file,
      `---\n${stringifyYaml(frontmatter).trimEnd()}\n---\n\n${description}\n`,
    );
  }
}

async function deleteStrays(dir, keep) {
  let names = [];
  try {
    names = await readdir(dir);
  } catch {
    return;
  }
  for (const name of names) {
    if (!keep.has(name) && (name.endsWith(".md") || name.endsWith(".json"))) {
      await rm(path.join(dir, name));
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
