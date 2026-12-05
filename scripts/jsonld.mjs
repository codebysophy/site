export function personNode({ id, name, url, image, sameAs, jobTitle, alternateName }) {
  return {
    "@type": "Person",
    "@id": id,
    name,
    alternateName,
    url,
    image,
    jobTitle,
    sameAs,
  };
}

export function websiteNode({ id, name, url, searchUrl, publisherId }) {
  return {
    "@type": "WebSite",
    "@id": id,
    name,
    url,
    publisher: { "@id": publisherId },
    potentialAction: {
      "@type": "SearchAction",
      target: `${searchUrl}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function videoObjectNode({
  name,
  description,
  thumbnailUrl,
  uploadDate,
  embedUrl,
  pageUrl,
  transcript,
  publisherId,
}) {
  const node = {
    "@type": "VideoObject",
    name,
    description,
    thumbnailUrl,
    uploadDate,
    embedUrl,
    url: pageUrl,
    publisher: publisherId ? { "@id": publisherId } : undefined,
  };
  if (transcript) node.transcript = transcript;
  return node;
}

export function faqPageNode(faq) {
  return {
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
