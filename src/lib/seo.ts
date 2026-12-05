import type { Series, Video } from "./videos";
import { absoluteUrl } from "./urls";
import { seriesTitle } from "./videos";
import profile from "../data/profile.json";
import { faqPageNode, personNode, videoObjectNode, websiteNode } from "../../scripts/jsonld.mjs";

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
  return profile.socials.map((item) => item.href);
}

export function identityGraph() {
  return [
    {
      "@type": "Organization",
      "@id": orgId(),
      name: SITE_NAME,
      url: siteOrigin(),
      logo: absoluteUrl(profile.photo),
      sameAs: sameAs(),
    },
    personNode({
      id: personId(),
      name: profile.name,
      alternateName: profile.alternateName,
      url: absoluteUrl("about/"),
      image: absoluteUrl(profile.photo),
      jobTitle: profile.jobTitle,
      worksFor: profile.worksFor,
      alumniOf: profile.alumniOf,
      sameAs: sameAs(),
    }),
    websiteNode({
      id: websiteId(),
      name: SITE_NAME,
      url: siteOrigin(),
      searchUrl: absoluteUrl("search/"),
      publisherId: orgId(),
    }),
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
        url: absoluteUrl(`videos/${video.slug}/?t=${segment.start}`),
      };
      if (next) clip.endOffset = next.start;
      else if (video.durationSeconds != null) clip.endOffset = video.durationSeconds;
      return clip;
    });
    const transcript = video.transcript.length
      ? video.transcript.map((segment) => segment.text).join(" ")
      : undefined;
    const videoObject = videoObjectNode({
      name: video.title,
      description: video.tldr,
      thumbnailUrl: [video.thumbnailWide, video.thumbnailVertical],
      uploadDate: video.publishedAt || video.date,
      embedUrl: `https://www.youtube.com/embed/${video.youtubeId}`,
      pageUrl: page,
      transcript,
      publisherId: orgId(),
    }) as Record<string, unknown>;
    videoObject.potentialAction = {
      "@type": "WatchAction",
      target: `https://www.youtube.com/embed/${video.youtubeId}`,
    };
    if (video.duration) videoObject.duration = video.duration;
    if (video.transcript.length) videoObject.hasPart = clips;
    graph.push(videoObject);
  }

  if (video.faq.length) graph.push(faqPageNode(video.faq));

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
