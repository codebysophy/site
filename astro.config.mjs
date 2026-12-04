import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import tailwindcss from "@tailwindcss/vite";
import { siteConfig } from "./site.config.mjs";

export default defineConfig({
  site: siteConfig.url,
  base: siteConfig.base,
  output: "static",
  trailingSlash: "always",
  integrations: [mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
});
