/**
 * Public hostname and base path.
 *
 * This is the only file to edit when the site moves to a custom domain.
 *
 * GitHub Pages project site (current):
 *   url:  'https://codebysophy.github.io'
 *   base: '/codebysophy-website'
 *
 * Custom domain later (for example https://codebysophy.dev):
 *   url:  'https://codebysophy.dev'
 *   base: '/'
 *
 * Astro reads `url` and `base` from astro.config.mjs, which imports this
 * file. Canonical URLs, sitemaps, RSS, llms.txt, and robots.txt are built
 * from Astro's site and base, so they follow this file.
 */
export const siteConfig = {
  url: "https://codebysophy.github.io",
  base: "/codebysophy-website",
};
