/** Site paths. `BASE_URL` and `SITE` come from site.config.mjs via Astro. */

export function pagePath(path: string): string {
  const base = import.meta.env.BASE_URL;
  const trimmed = path.replace(/^\//, "");
  const joined = `${base}${trimmed}`;
  if (joined.includes("?")) {
    const [pathname, query] = joined.split("?");
    const slashed = pathname.endsWith("/") || /\.[a-z0-9]+$/i.test(pathname) ? pathname : `${pathname}/`;
    return `${slashed}?${query}`;
  }
  if (/\.[a-z0-9]+$/i.test(joined)) return joined;
  return joined.endsWith("/") ? joined : `${joined}/`;
}

export function absoluteUrl(path: string): string {
  return new URL(pagePath(path), import.meta.env.SITE).href;
}

export function videoPath(slug: string, start?: number): string {
  const path = `videos/${slug}/`;
  if (start == null) return pagePath(path);
  return pagePath(`${path}?start=${start}`);
}
