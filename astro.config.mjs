import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { siteConfig } from "./site.config.mjs";

const siteUrl = siteConfig.url.replace(/\/$/, "");
const basePath = siteConfig.base === "/" ? "" : siteConfig.base.replace(/\/$/, "");

export default defineConfig({
  site: siteConfig.url,
  base: siteConfig.base,
  output: "static",
  trailingSlash: "always",
  integrations: [
    mdx(),
    sitemap({
      filter: (page) =>
        !page.includes("/moments/") && !/\/404\/?$/.test(page) && !/\.(txt|xml)$/.test(page),
      customSitemaps: [`${siteUrl}${basePath}/sitemap-video.xml`],
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
