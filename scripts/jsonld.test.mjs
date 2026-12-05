import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { faqPageNode, personNode, videoObjectNode, websiteNode } from "./jsonld.mjs";

const origin = "https://codebysophy.github.io/site/";

describe("JSON-LD", () => {
  it("describes Sophy as a person with a photo and social profiles", () => {
    const person = personNode({
      id: `${origin}#person`,
      name: "Sophy",
      alternateName: "codebysophy",
      url: `${origin}about/`,
      image: `${origin}sophy.jpg`,
      jobTitle: "Software engineer and creator",
      sameAs: ["https://github.com/codebysophy"],
    });
    assert.equal(person["@type"], "Person");
    assert.equal(person.jobTitle, "Software engineer and creator");
    assert.equal(person.image, `${origin}sophy.jpg`);
    assert.deepEqual(person.sameAs, ["https://github.com/codebysophy"]);
  });

  it("points WebSite search at the site search page", () => {
    const site = websiteNode({
      id: `${origin}#website`,
      name: "codebysophy",
      url: origin,
      searchUrl: `${origin}search/`,
      publisherId: `${origin}#organization`,
    });
    assert.equal(site.potentialAction["@type"], "SearchAction");
    assert.equal(site.potentialAction.target, `${origin}search/?q={search_term_string}`);
  });

  it("includes the transcript on VideoObject only when one exists", () => {
    const withTranscript = videoObjectNode({
      name: "Two pointers",
      description: "A short explainer.",
      thumbnailUrl: "https://i.ytimg.com/vi/cnMjUcAJ3fw/hqdefault.jpg",
      uploadDate: "2026-09-08",
      embedUrl: "https://www.youtube.com/embed/cnMjUcAJ3fw",
      pageUrl: `${origin}videos/two-pointers/`,
      transcript: "Two pointers walk inward.",
    });
    assert.equal(withTranscript.transcript, "Two pointers walk inward.");
    assert.equal(withTranscript.uploadDate, "2026-09-08");
    const without = videoObjectNode({
      name: "Two pointers",
      description: "A short explainer.",
      thumbnailUrl: "https://i.ytimg.com/vi/cnMjUcAJ3fw/hqdefault.jpg",
      uploadDate: "2026-09-08",
      embedUrl: "https://www.youtube.com/embed/cnMjUcAJ3fw",
      pageUrl: `${origin}videos/two-pointers/`,
    });
    assert.equal("transcript" in without, false);
  });

  it("builds FAQPage from the questions that are on the page", () => {
    const faq = faqPageNode([{ q: "Who is Sophy?", a: "A software engineer." }]);
    assert.equal(faq["@type"], "FAQPage");
    assert.equal(faq.mainEntity[0]["@type"], "Question");
    assert.equal(faq.mainEntity[0].acceptedAnswer.text, "A software engineer.");
  });
});
