#!/usr/bin/env node
/**
 * Fails if a committed video is missing the fields the pages and schema need.
 * Transcripts are required only when a caption file was actually stored.
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";

const root = path.resolve(import.meta.dirname, "..");
const videoDir = path.join(root, "src/content/videos");
const forbidden = [/engineering older sis/i, /older sis/i, /we do not gatekeep/i];

function frontmatter(raw) {
  const match = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!match) throw new Error("missing frontmatter");
  return parse(match[1]);
}

const names = (await readdir(videoDir)).filter((name) => name.endsWith(".md"));
if (!names.length) {
  console.error("No videos in src/content/videos.");
  process.exit(1);
}

const errors = [];
let day3 = null;
for (const name of names) {
  const raw = await readFile(path.join(videoDir, name), "utf8");
  for (const pattern of forbidden) {
    if (pattern.test(raw)) errors.push(`${name} contains forbidden copy ${pattern}`);
  }
  const data = frontmatter(raw);
  const id = data.platforms?.youtube;
  if (!data.title) errors.push(`${name} missing title`);
  if (!data.tldr || !String(data.tldr).trim()) errors.push(`${name} missing tldr`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data.date).slice(0, 10))) errors.push(`${name} bad date`);
  if (!data.slug) errors.push(`${name} missing slug`);
  if (!id || !/^[\w-]{11}$/.test(id)) errors.push(`${name} missing YouTube id`);
  if (data.date < "2026-06-01") errors.push(`${name} is before the launch cutoff`);
  if (data.captions_status === "ok" || data.captions_status === "approved-mock") {
    if (!data.transcript_file) errors.push(`${name} claims captions but has no transcript file`);
    else {
      const transcript = JSON.parse(
        await readFile(path.join(root, "src/data/transcripts", data.transcript_file), "utf8"),
      );
      if (!transcript.segments?.length) errors.push(`${name} transcript is empty`);
      if (transcript.youtube !== id) errors.push(`${name} transcript youtube id mismatch`);
    }
  }
  if (id === "cnMjUcAJ3fw") day3 = data;
}

if (!day3) errors.push("Day 3 (cnMjUcAJ3fw) is missing");
else {
  if (day3.slug !== "two-pointers") errors.push("Day 3 slug should stay two-pointers");
  if (day3.tldr_status !== "draft") errors.push("Day 3 tldr should stay a draft");
  if (!day3.faq?.length) errors.push("Day 3 FAQ draft is missing");
  if (day3.series !== "dsa-toddler" || day3.series_day !== 3) {
    errors.push("Day 3 should be dsa-toddler day 3, from its caption");
  }
}

const catalog = JSON.parse(await readFile(path.join(root, "src/data/catalog.json"), "utf8"));
if (catalog.videos.length !== names.length) {
  errors.push(`catalog has ${catalog.videos.length} videos, markdown has ${names.length}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`Content OK: ${names.length} videos.`);
