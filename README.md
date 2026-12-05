# codebysophy

Search everything I’ve talked about. A static video library for the public YouTube channel [@codebysophy](https://www.youtube.com/@codebysophy): transcripts where we have them, titles, descriptions, and an on-site YouTube player that can start at a spoken line.

The planned public URL is `https://codebysophy.github.io/site/`.

## Stack

Astro (static) + MDX + TypeScript + Tailwind CSS + Pagefind. No server. Search runs in the browser.

## One config change for a custom domain

[`site.config.mjs`](site.config.mjs) is the only file that sets the public origin and base path.

```js
// GitHub Pages project site (current)
url: "https://codebysophy.github.io",
base: "/site",

// Later, for example codebysophy.dev
url: "https://codebysophy.dev",
base: "/",
```

Canonical URLs, the sitemap, the video sitemap, RSS, `llms.txt`, and `robots.txt` all follow that file.

## Run it locally

```bash
npm install
npm run build      # astro build, then Pagefind
npm run preview    # http://127.0.0.1:4321/site/
```

`npm test` checks the ingest helpers. `npm run verify:content` checks the committed catalog. `npm run verify:build` checks the built HTML (canonicals, VideoObject, Clip, sitemaps, crawler policy).

Search needs the Pagefind index, so use `preview` after `build`. `npm run dev` renders pages, but the search index is not there until a production build.

## Ingest

The channel is `UC6qxI-323FZlQfG_r4cLmVA`. The library is every public video dated on or after **2026-06-01** (Pacific calendar date). Nothing older is included, and the pages do not call this the full channel.

```bash
# both optional
export YOUTUBE_API_KEY=...
export SUPADATA_API_KEY=...
npm run ingest
# one-off, at most 40 videos that are not already cached from Supadata
npm run ingest -- --backfill
```

Order:

1. **YouTube Data API v3** when `YOUTUBE_API_KEY` is set. `playlistItems` + `videos.list` for titles, dates, descriptions, duration, and view counts. Quota is 10,000 units/day; one nightly run of this channel is a small slice of that.
2. **Otherwise** the public RSS feed (latest ~15, with exact timestamps) plus `yt-dlp --flat-playlist` for the uploads playlist, then each watch page for the publish date, description, and view count.

Transcripts: when `SUPADATA_API_KEY` is set, ingest calls `GET https://api.supadata.ai/v1/transcript` with header `x-api-key`. It tries `mode=native` first, then `mode=auto`, and stores each cue’s millisecond offset as a start second. A video whose saved transcript is already `source: "supadata"` is not fetched again. A daily run only asks for videos that have no transcript yet. `--backfill` (also the workflow_dispatch input `backfill_transcripts`) refetches up to 40 others. If the key is missing, ingest skips that call and keeps the captions already in the repo. It does not fail the build.

After Supadata, captions still try `yt-dlp` with `--skip-download` (subtitles only, never the video file), then the Shorts-page timedtext URL. A Data API key cannot download caption tracks; that official call needs OAuth, which this script does not use. Datacenter IPs are often stopped by YouTube’s bot check. When that happens, ingest keeps any transcript already committed and does not invent lines. Day 3 is the exception documented in `DECISIONS.md`.

Generated files are committed so a build does not need the network:

- `src/data/catalog.json` and `src/data/slugs.json`
- `src/content/videos/*.md`
- `src/content/series/*.md`
- `src/data/transcripts/*.json` when a transcript exists

Re-runs keep slugs, and they keep takeaways, FAQ, and summaries whose status is `draft` or `reviewed`. Install `yt-dlp` on the machine that runs ingest (`pip install -U yt-dlp`). The script looks it up on `PATH`.

A daily GitHub Action (`.github/workflows/deploy.yml`, 13:15 UTC) runs ingest, commits catalog changes, rebuilds, and deploys. A push to `main` also deploys the committed catalog without re-fetching.

## GitHub Pages

1. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. The workflow uses `actions/upload-pages-artifact` and `actions/deploy-pages`.

This repository is private. On the free plan a private repo cannot publish to GitHub Pages, so the deploy job will fail until the repo is **public again** or the account is on **GitHub Pro**. The workflow stays as-is either way.

Pull requests run `.github/workflows/ci.yml` and upload a `site-preview` artifact. They do not deploy.

### `robots.txt` on a project site

Crawlers only read `robots.txt` from the host root (`https://codebysophy.github.io/robots.txt`). This project site serves it at `https://codebysophy.github.io/site/robots.txt`, so Google will not apply the allow rules or the sitemap lines until a custom domain serves the same files at `/`. The generated `robots.txt` says this in a comment. Switching `site.config.mjs` to that domain puts `robots.txt`, both sitemaps, and `llms.txt` on the host root.

## Secrets

| Name | Required | What it does |
| --- | --- | --- |
| `YOUTUBE_API_KEY` | No | YouTube Data API v3 key for the scheduled ingest. Stored as an Actions secret. Never commit it. |
| `SUPADATA_API_KEY` | No | Supadata transcript key. Stored as an Actions secret. Never commit it. A missing secret skips transcript fetch. |

There is no analytics tag.

## What’s in the MVP

Home (portrait, about, and contact), video library (series and topic filters, plus last-30-days), video pages with a YouTube embed and `?t=` seeking (`?start=` still works), moment search, the now section (Techmas and learn.java), and the SEO/AEO baseline (Person, WebSite SearchAction, VideoObject, Clip, FAQPage, sitemaps, RSS, `llms.txt`, crawler policy).

Details and the open choices (crawler training bots, domain) are in [`DECISIONS.md`](DECISIONS.md). The work is all rights reserved. There is no open-source license file.

## Known gaps

- Caption download is blocked from this network and is likely blocked on GitHub-hosted runners too. Only Day 3 has a transcript (the approved mock’s cleaned captions). Other results are title and description matches, labeled as such. A transcript is not invented to fill the index.
- Day 3’s summary, takeaways, and FAQ are drafts for Sophy’s review.
- TikTok and Instagram are not matched to individual videos yet.
- Days 6 and 9 are omitted. No YouTube id was confirmed.
- Follower counts are the Nov 2026 figures, not live.
- “Last 30 days” is computed at build time and moves when the site rebuilds.
- Google’s Rich Results Test needs a public URL. `npm run verify:build` checks the same required fields locally.
- Custom domain, Search Console, and IndexNow are later (CBS-SITE-13).
- Pages will not go live while the repo is private on the free plan.
