#!/usr/bin/env node
/**
 * Checks the built site for SEO/AEO fields, the Pagefind index, and the
 * project-site base path. This is the local stand-in for Google's Rich
 * Results Test, which needs a public URL.
 */
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { siteConfig } from "../site.config.mjs";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const base = siteConfig.base === "/" ? "" : siteConfig.base.replace(/\/$/, "");
const origin = siteConfig.url.replace(/\/$/, "");
const errors = [];

async function read(rel) {
  return readFile(path.join(dist, rel), "utf8");
}

function must(condition, message) {
  if (!condition) errors.push(message);
}

const home = await read("index.html");
must(home.includes("Search everything I’ve talked about."), "home hero is missing");
must(home.includes('lang="en"'), "home is missing lang=en");
must(home.includes("SearchAction"), "home is missing SearchAction");
must(/your engineering older sis/i.test(home), "home bio is missing");
must(/we do not gatekeep tech over here/i.test(home), "home motto is missing");
must(home.includes("Sophia M., codebysophy"), "home portrait alt text");
must(home.includes("Sophia is a senior software engineer"), "home bio");
const familyName = "M" + "inaya";
must(!home.includes(familyName), "home should not use the family name");
must(home.includes("More about me"), "home about link");
must(home.includes("mailto:codebysophy@gmail.com"), "home contact email");
must(home.includes("https://www.linkedin.com/in/sophia-minaya/"), "home LinkedIn");
must(home.includes("Dec 1 to Dec 25"), "Techmas dates");
must(home.includes("A free 25-day advent build to plan, code, and deploy a live 2027 goal tracker"), "Techmas description");
const oldTechmasDate = ["Dec", "14"].join(" ");
const oldTechmasMonth = ["December", "14"].join(" ");
const oldTechmasLength = ["12", "days"].join(" ");
must(
  !home.includes(oldTechmasDate) && !home.includes(oldTechmasMonth) && !new RegExp(oldTechmasLength, "i").test(home),
  "Techmas should not use the old dates",
);
must(home.includes("https://codebysophy.github.io/techmas-2026/"), "Techmas card should link the live site");
must(home.includes("https://www.youtube.com/@Learn-Java"), "learn.java card should link LearnJava on YouTube");
must(home.includes("Senior Software Engineer and Developer Advocate, Java in Education"), "Person jobTitle");
must(home.includes('"name":"Oracle"'), "Person worksFor Oracle");
must(home.includes("University of California, Irvine"), "Person alumniOf");
must(!home.includes("OneBased"), "home should not mention OneBased");
must(!home.includes("github.com/codebysophy/techmas-2026"), "Techmas card should not link the GitHub repo");
must(!/\bviews\b/i.test(home), "home should not render view counts");

const about = await read("about/index.html");
must(about.includes("<h1>Sophia M.</h1>"), "about heading");
must(about.includes("for students and educators learning and teaching Java"), "Learn.java description");
must(about.includes("official Learn.java video lessons"), "Learn Java YouTube description");
must(about.includes("Java-based hackathons and hardware projects on Hackster"), "Hackster description");
must(about.includes("for professional Java developers"), "Dev.java description");
must(!about.includes(familyName), "about should not use the family name");
must(about.includes("Java Platform Group, Oracle"), "about subtitle");
must(about.includes("more than 73 billion Java Virtual Machines"), "about bio");
must(about.includes("https://learn.java"), "Learn.java resource");
must(about.includes("https://youtube.com/@learn-java"), "Learn Java YouTube resource");
must(about.includes("https://www.hackster.io/java"), "Hackster resource");
must(about.includes("https://dev.java"), "Dev.java resource");
must(about.includes("2.3 million members"), "Hackster is still in the bio");
must(!about.includes("OneBased"), "about should not mention OneBased");

const robots = await read("robots.txt");
for (const bot of ["GPTBot", "ChatGPT-User", "PerplexityBot", "ClaudeBot", "anthropic-ai", "Google-Extended"]) {
  must(robots.includes(`User-agent: ${bot}`), `robots.txt missing ${bot}`);
}
must(/#\s*User-agent:\s*CCBot/.test(robots), "CCBot should stay commented");
must(/#\s*User-agent:\s*Bytespider/.test(robots), "Bytespider should stay commented");
must(/#\s*User-agent:\s*Applebot-Extended/.test(robots), "Applebot-Extended should stay commented");
must(robots.includes("llms.txt"), "robots.txt should point at llms.txt");
must(robots.includes("host root"), "robots.txt should document the project-site limitation");
must(robots.includes(`${origin}${base}/sitemap-index.xml`), "robots.txt sitemap URL is wrong");
must(robots.includes(`${origin}${base}/sitemap-video.xml`), "robots.txt video sitemap URL is wrong");

const sitemapIndex = await read("sitemap-index.xml");
const sitemap = await read("sitemap-0.xml");
must(sitemapIndex.includes("sitemap-0.xml"), "sitemap index missing the page sitemap");
must(sitemapIndex.includes("sitemap-video.xml"), "sitemap index missing the video sitemap");
must(sitemap.includes(`${origin}${base}/videos/two-pointers/`), "sitemap missing Day 3");
must(sitemap.includes(`${origin}${base}/about/`), "sitemap missing About");
must(!sitemap.includes("/moments/"), "sitemap should not list moment stubs");

const videoSitemap = await read("sitemap-video.xml");
must(videoSitemap.includes("https://www.youtube.com/embed/cnMjUcAJ3fw"), "video sitemap player_loc");
must(!/googlevideo\.com|\.mp4/.test(videoSitemap), "video sitemap must not host an mp4");
must(videoSitemap.includes("<video:title>"), "video sitemap missing titles");

const llms = await read("llms.txt");
must(llms.includes("codebysophy"), "llms.txt missing");
must(llms.includes("/videos/two-pointers/"), "llms.txt missing Day 3");

const rss = await read("rss.xml");
must(rss.includes("<item>"), "rss missing items");

await stat(path.join(dist, "pagefind/pagefind.js"));
const day3 = await read("videos/two-pointers/index.html");
must(day3.includes('lang="en"'), "Day 3 missing lang");
must(day3.includes("<h1>"), "Day 3 missing h1");
must((day3.match(/<h1[\s>]/g) || []).length === 1, "Day 3 should have one h1");
must(day3.includes(`${origin}${base}/videos/two-pointers/`), "Day 3 canonical");
must(day3.includes("youtube.com/embed/cnMjUcAJ3fw"), "Day 3 embed");
must(day3.includes('"@type":"VideoObject"') || day3.includes('"@type": "VideoObject"'), "Day 3 VideoObject");
must(day3.includes("two pointers"), "Day 3 transcript text");
must(day3.includes("Clip"), "Day 3 Clip markup");
must(day3.includes("FAQPage"), "Day 3 FAQPage");
must(!day3.includes("Draft for Sophy") && !day3.includes("not final teaching copy"), "Day 3 should not show a review note");
must(day3.includes("What is the two pointers pattern?"), "Day 3 FAQ stays on the page");
for (const field of ["uploadDate", "thumbnailUrl", "embedUrl", "description"]) {
  must(day3.includes(field), `Day 3 VideoObject missing ${field}`);
}
const ldMatch = day3.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
must(ldMatch, "Day 3 JSON-LD missing");
if (ldMatch) {
  const graph = JSON.parse(ldMatch[1]);
  const videoObject = graph["@graph"].find((node) => node["@type"] === "VideoObject");
  must(videoObject?.name && videoObject.embedUrl && videoObject.uploadDate, "VideoObject fields incomplete");
  must(Array.isArray(videoObject?.hasPart) && videoObject.hasPart.length >= 5, "Clip hasPart is thin");
  must(videoObject.hasPart.every((clip) => String(clip.url).includes("?t=")), "Clip URLs need ?t=");
  must(videoObject.transcript, "Day 3 VideoObject transcript");
}

const moment = await read("moments/two-pointers/10/index.html");
must(moment.includes("noindex"), "moment page should be noindex");
must(moment.includes("data-pagefind-body"), "moment page should be indexed by Pagefind");
must(moment.includes("?t="), "moment canonical should deep-link with ?t=");

const library = await read("videos/index.html");
must(library.includes("not the full channel history") || library.includes("since June 1, 2026"), "library scope copy");
must(library.includes("CollectionPage"), "library CollectionPage");
must(!/\bviews\b/i.test(library), "library should not render view counts");
const search = await read("search/index.html");
must(!/\bviews\b/i.test(search), "search should not render view counts");

const videoDirs = await readdir(path.join(dist, "videos"), { withFileTypes: true });
for (const entry of videoDirs) {
  if (!entry.isDirectory()) continue;
  const html = await read(`videos/${entry.name}/index.html`);
  if (/engineering older sis|we do not gatekeep tech over here/i.test(html)) {
    errors.push(`${entry.name} repeats the about-page bio`);
  }
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!match) {
    errors.push(`${entry.name} missing JSON-LD`);
    continue;
  }
  const data = JSON.parse(match[1]);
  const videoObject = data["@graph"]?.find((node) => node["@type"] === "VideoObject");
  if (!videoObject) {
    errors.push(`${entry.name} missing VideoObject`);
    continue;
  }
  for (const field of ["name", "description", "thumbnailUrl", "uploadDate", "embedUrl"]) {
    if (!videoObject[field]) errors.push(`${entry.name} VideoObject missing ${field}`);
  }
  if (!String(videoObject.embedUrl).includes("youtube.com/embed/")) {
    errors.push(`${entry.name} embedUrl is not a YouTube embed`);
  }
  if (videoObject.interactionStatistic) errors.push(`${entry.name} should not publish a view count`);
  if (/\bviews\b/i.test(html)) errors.push(`${entry.name} renders a view count`);
  if (!html.includes('rel="canonical"')) errors.push(`${entry.name} missing canonical`);
  const hasTranscript = html.includes('data-has-transcript="true"');
  if (hasTranscript && !videoObject.transcript) errors.push(`${entry.name} transcript missing from VideoObject`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Build OK.");
