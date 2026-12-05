/// <reference types="astro/client" />

declare module "*.md?raw" {
  const content: string;
  export default content;
}

declare module "../../scripts/jsonld.mjs" {
  export function personNode(input: {
    id: string;
    name: string;
    url: string;
    image: string;
    sameAs: string[];
    jobTitle: string;
    alternateName?: string | string[];
    worksFor?: string;
    alumniOf?: string;
  }): Record<string, unknown>;
  export function websiteNode(input: {
    id: string;
    name: string;
    url: string;
    searchUrl: string;
    publisherId: string;
  }): Record<string, unknown>;
  export function videoObjectNode(input: {
    name: string;
    description: string;
    thumbnailUrl: string | string[];
    uploadDate: string;
    embedUrl: string;
    pageUrl: string;
    transcript?: string;
    publisherId?: string;
  }): Record<string, unknown>;
  export function faqPageNode(faq: { q: string; a: string }[]): Record<string, unknown>;
}
