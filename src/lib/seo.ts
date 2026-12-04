import type { Series, Video } from "./videos";
import { absoluteUrl } from "./urls";
import { seriesTitle } from "./videos";

const SITE_NAME = "codebysophy";

export function siteOrigin(): string {
  return new URL(import.meta.env.BASE_URL, import.meta.env.SITE).href;
}

export function personId(): string {
  return `${siteOrigin()}#person`;
}

export function orgId(): string {
  return `${siteOrigin()}#organization`;
}

export function websiteId(): string {
  return `${siteOrigin()}#website`;
}

export function sameAs(): string[] {
  return [
    "https://www.youtube.com/@codebysophy",
    "https://www.tiktok.com/@codebysophy",
    "https://www.instagram.com/codebysophy",
    "https://github.com/codebysophy",
    siteOrigin(),
  ];
}

export function identityGraph() {
  return [
    {
      "@type": "Organization",
      "@id": orgId(),
      name: SITE_NAME,
      url: siteOrigin(),
      sameAs: sameAs(),
    },
    {
      "@type": "Person",
      "@id": personId(),
      name: "Sophy",
      alternateName: SITE_NAME,
      url: siteOrigin(),
      sameAs: sameAs(),
    },
    {
      "@type": "WebSite",
      "@id": websiteId(),
      name: SITE_NAME,
      url: siteOrigin(),
      publisher: { "@id": orgId() },
      potentialAction: {
        "@type": "SearchAction",
        target: `${absoluteUrl("search/")}?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

export function breadcrumb(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function videoObjects(video: Video, series: Series[]) {
  const page = absoluteUrl(`videos/${video.slug}/`);
  const name = seriesTitle(series, video.series);
  const crumbs = [
    { name: "Home", path: "" },
    { name: "Videos", path: "videos/" },
  ];
  if (video.series && name) {
    crumbs.push({ name, path: `videos/#${video.series}` });
  }
  crumbs.push({ name: video.title, path: `videos/${video.slug}/` });

  const graph: Record<string, unknown>[] = [
    breadcrumb(crumbs),
    {
      "@type": "TechArticle",
      headline: video.title,
      description: video.tldr,
      datePublished: video.publishedAt || video.date,
      dateModified: video.publishedAt || video.date,
      author: { "@id": personId() },
      publisher: { "@id": orgId() },
      mainEntityOfPage: page,
      image: video.thumbnailWide,
    },
  ];

  if (video.youtubeId) {
    const clips = video.transcript.map((segment, index) => {
      const next = video.transcript[index + 1];
      const clip: Record<string, unknown> = {
        "@type": "Clip",
        name: segment.text.slice(0, 110),
        startOffset: segment.start,
        url: absoluteUrl(`videos/${video.slug}/?start=${segment.start}`),
      };
      if (next) clip.endOffset = next.start;
      else if (video.durationSeconds != null) clip.endOffset = video.durationSeconds;
      return clip;
    });
    const videoObject: Record<string, unknown> = {
      "@type": "VideoObject",
      name: video.title,
      description: video.tldr,
      thumbnailUrl: [video.thumbnailWide, video.thumbnailVertical],
      uploadDate: video.publishedAt || video.date,
      embedUrl: `https://www.youtube.com/embed/${video.youtubeId}`,
      publisher: { "@id": orgId() },
      url: page,
      potentialAction: {
        "@type": "WatchAction",
        target: `https://www.youtube.com/embed/${video.youtubeId}`,
      },
    };
    if (video.duration) videoObject.duration = video.duration;
    if (video.transcript.length) {
      videoObject.transcript = video.transcript.map((segment) => segment.text).join(" ");
      videoObject.hasPart = clips;
    }
    graph.push(videoObject);
  }

  if (video.faq.length) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: video.faq.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    });
  }

  return graph;
}

export function libraryGraph(videos: Video[]) {
  return [
    {
      "@type": "CollectionPage",
      name: "Videos",
      description: `Public YouTube videos from codebysophy published since June 1, 2026. ${videos.length} videos in this library.`,
      url: absoluteUrl("videos/"),
      isPartOf: { "@id": websiteId() },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: videos.length,
        itemListElement: videos.map((video, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: absoluteUrl(`videos/${video.slug}/`),
          name: video.title,
        })),
      },
    },
    breadcrumb([
      { name: "Home", path: "" },
      { name: "Videos", path: "videos/" },
    ]),
  ];
}
