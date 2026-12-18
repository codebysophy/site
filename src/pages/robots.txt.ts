import type { APIRoute } from "astro";
import { absoluteUrl } from "../lib/urls";

export const GET: APIRoute = () => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const moments = `${base}/moments/`;
  const body = `# codebysophy video library
# AI crawlers: answer engines are allowed. Training-only crawlers below stay commented
# until Sophy allows or denies them (CBS-SITE-1).
# A short guide for assistants lives at ${absoluteUrl("llms.txt")}

# Project-site limitation: crawlers only read robots.txt from the host root
# (https://codebysophy.github.io/robots.txt). This file is served at
# ${absoluteUrl("robots.txt")} because the site lives under ${base || "/"}.
# Google will not apply these rules until the site is on a custom domain,
# where this same file is served from the host root. Change site.config.mjs
# (url + base) when that domain is ready. The Disallow path below follows base.

User-agent: *
Allow: /
Disallow: ${moments}

User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: anthropic-ai
Allow: /

User-agent: Google-Extended
Allow: /

# Training-only crawlers — decide explicitly before uncommenting.
# User-agent: CCBot
# Disallow: /
# User-agent: Bytespider
# Disallow: /
# User-agent: Applebot-Extended
# Disallow: /

Sitemap: ${absoluteUrl("sitemap-index.xml")}
Sitemap: ${absoluteUrl("sitemap-video.xml")}
`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
