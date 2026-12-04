import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseDisplayDate,
  calendarDateInPT,
  displayTitle,
  slugifyTitle,
  topicsFor,
  classifySeries,
  isoDuration,
  parseWatchPage,
  parseRss,
  firstSentences,
  githubUrls,
  sourcedTldr,
} from "./youtube.mjs";

describe("dates", () => {
  it("parses YouTube's watch-page date", () => {
    assert.equal(parseDisplayDate("Sep 8, 2026"), "2026-09-08");
    assert.equal(parseDisplayDate("Dec 3, 2026"), "2026-12-03");
  });

  it("converts an RSS timestamp to a Pacific calendar date", () => {
    assert.equal(calendarDateInPT("2026-12-04T00:46:09+00:00"), "2026-12-03");
  });
});

describe("titles and slugs", () => {
  it("strips trailing hashtags for display", () => {
    assert.equal(
      displayTitle("The two pointers trick you need to know #datastructures #algorithms"),
      "The two pointers trick you need to know",
    );
  });

  it("builds a short slug", () => {
    assert.equal(slugifyTitle("How to learn Java in the right order"), "learn-java-right-order");
  });
});

describe("topics and series", () => {
  it("tags from the words that are actually in the title", () => {
    assert.deepEqual(topicsFor("HashMaps explained for beginners"), ["dsa"]);
    assert.deepEqual(topicsFor("How to learn Java in the right order"), ["java"]);
    assert.ok(topicsFor("Lead with curiosity when networking").includes("career"));
    assert.ok(topicsFor("How to Write a Software Spec Before You or AI Writes Code").includes("ai"));
    assert.ok(topicsFor("The Secret to Instant Raspberry Pi Setup").includes("hardware"));
  });

  it("does not treat Techmas day numbers as the DSA series", () => {
    const result = classifySeries({
      id: "mH0KlqJTWjA",
      title: "System Design for Beginners",
      description: "This is Day 3 of Techmas, a free 25-day build.",
      transcriptText: "",
    });
    assert.equal(result.series, "techmas");
    assert.equal(result.seriesDay, 3);
  });

  it("reads the DSA day from the caption line", () => {
    const result = classifySeries({
      id: "cnMjUcAJ3fw",
      title: "The two pointers trick you need to know",
      description: "",
      transcriptText: "This is day three of explaining data structures and algorithms to you like a toddler",
    });
    assert.equal(result.series, "dsa-toddler");
    assert.equal(result.seriesDay, 3);
  });

  it("keeps a confirmed DSA id in the series without inventing a day", () => {
    const result = classifySeries({
      id: "w6bbOI-ZO4I",
      title: "HashMaps explained for beginners",
      description: "",
      transcriptText: "",
    });
    assert.equal(result.series, "dsa-toddler");
    assert.equal(result.seriesDay, null);
  });
});

describe("watch page and rss", () => {
  it("reads title, date, views, and description from a watch page fragment", () => {
    const html = `
      <meta property="og:title" content="The two pointers trick you need to know #datastructures #algorithms">
      "publishDate":{"simpleText":"Sep 8, 2026"}
      "originalViewCount":"908"
      "attributedDescriptionBodyText":{"content":"No description has been added to this video.","commandRuns":[]}
    `;
    const parsed = parseWatchPage(html);
    assert.equal(parsed.date, "2026-09-08");
    assert.equal(parsed.viewCount, 908);
    assert.equal(parsed.description, "");
    assert.match(parsed.title, /two pointers/);
  });

  it("unescapes a real description", () => {
    const html = `"attributedDescriptionBodyText":{"content":"Line one\\n\\nDay 3 of Techmas.","commandRuns":[]}`;
    const parsed = parseWatchPage(`<meta property="og:title" content="System">` + html);
    assert.match(parsed.description, /Day 3 of Techmas/);
  });

  it("parses an RSS entry", () => {
    const xml = `<?xml version="1.0"?><feed><entry>
      <yt:videoId>mH0KlqJTWjA</yt:videoId>
      <title>System Design</title>
      <published>2026-12-04T00:46:09+00:00</published>
      <link rel="alternate" href="https://www.youtube.com/shorts/mH0KlqJTWjA"/>
      <media:group><media:description>Hello &amp; welcome</media:description>
      <media:statistics views="1135"/></media:group>
    </entry></feed>`;
    const [video] = parseRss(xml);
    assert.equal(video.id, "mH0KlqJTWjA");
    assert.equal(video.date, "2026-12-03");
    assert.equal(video.viewCount, 1135);
    assert.equal(video.description, "Hello & welcome");
    assert.equal(video.isShort, true);
  });
});

describe("copy helpers", () => {
  it("formats ISO durations", () => {
    assert.equal(isoDuration(53), "PT53S");
    assert.equal(isoDuration(159), "PT2M39S");
  });

  it("keeps a sourced tldr inside the description", () => {
    const result = sourcedTldr({
      title: "System Design",
      description: "How system design works for beginners: what happens when you click a button.",
      transcript: [],
    });
    assert.equal(result.tldr_status, "sourced");
    assert.match(result.tldr, /click a button/);
  });

  it("finds GitHub URLs and trims a long description", () => {
    assert.deepEqual(githubUrls("See https://github.com/codebysophy/pi-4led-blink."), [
      "https://github.com/codebysophy/pi-4led-blink",
    ]);
    const long = "Word ".repeat(120);
    assert.ok(firstSentences(long).length <= 421);
  });
});
