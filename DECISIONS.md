# Decisions

Confirmed for the MVP (CBS-SITE-1). Change these here before changing the site.

## Domain and repo

- v1 URL is the GitHub Pages project site `https://codebysophy.github.io/site/`.
- `codebysophy.dev` is not a blocker. Moving to a custom domain is one edit in `site.config.mjs` (`url` and `base`).
- The repo is `codebysophy/site`.
- While this repository is private on the GitHub free plan, Pages will not publish. The workflow is in place for when the repo is public again, or the account is on GitHub Pro.

## What is in the library

- Source of truth is the YouTube channel `UC6qxI-323FZlQfG_r4cLmVA` (`@codebysophy`).
- Launch scope is every public video whose Pacific calendar date is on or after 2026-06-01. Older uploads stay out.
- This is not the full channel history, and the pages say so.
- TikTok and Instagram are profile links in the footer. A video gets an “also on” link only when that video’s own URL is stored. Matching those posts is CBS-SITE-10 and is not in this MVP.
- Facebook is out.
- Day 6 (stacks vs queues) and Day 9 (binary search) are not listed. No YouTube id was confirmed for them, and none is invented here.
- Bibliamigo does not appear on the “working on” section.

## Crawlers

Answer-engine crawlers are allowed: `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `anthropic-ai`, `Google-Extended`.

Training-only crawlers stay commented in `robots.txt`: `CCBot`, `Bytespider`, `Applebot-Extended`.

`robots.txt` and the sitemaps are generated under the project base path. Crawlers only honor `robots.txt` at the host root, so these rules do not apply on `github.io` until a custom domain serves the site at `/`.

## Teaching copy

There was no model API available in this build.

- Day 3 (`cnMjUcAJ3fw`, slug `two-pointers`) uses the lightly cleaned captions from the approved Option AB mock, because YouTube blocked caption download from this network. The summary, takeaways, and FAQ stay marked draft in the data. The page shows that copy and does not show an internal review note.
- Every other video uses a summary taken from its YouTube description (or the title, when the description is empty). Takeaways and FAQ are an empty placeholder, with a note that they are not published yet.

## Topics and series

Topics are keyword tags applied to the real title (including hashtags), description, and transcript. They are not a hand-written catalog.

Series:

- `dsa-toddler` — the six ids named in CBS-SITE-7, plus any video whose own words say “like a toddler” or “day N of explaining”. Day numbers are stored only when the video says the day.
- `techmas` — videos whose description says Techmas. The series blurb is a sentence from those descriptions.

## Counts

The hero and footer use the Nov 2026 follower figures from the approved tickets: TikTok 63.5k, Instagram ~6k, YouTube ~3.5k. They are labeled “as of Nov 2026”. Ingest still stores each video’s view count in the catalog. The site does not show it.

## Rights

There is no open-source license. The package is marked `UNLICENSED`. The site source, video titles, descriptions, and transcripts are all rights reserved.

## Analytics

None.

## Voice

The About page uses Sophia’s official bio. The home page keeps “your engineering older sis” and “we do not gatekeep tech over here” as a small tagline under the photo. Those phrases stay off the video pages.
