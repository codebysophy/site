import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  fetchSupadataTranscript,
  segmentsFromSupadata,
  shouldFetchTranscript,
  transcriptRequestUrl,
} from "./supadata.mjs";

describe("Supadata transcript parser", () => {
  it("converts millisecond offsets to start seconds and drops empty lines", () => {
    const segments = segmentsFromSupadata({
      lang: "en",
      content: [
        { text: "Hello there", offset: 0, duration: 1500 },
        { text: "  ", offset: 1500 },
        { text: "two pointers", offset: 10500, duration: 2000 },
      ],
    });
    assert.deepEqual(segments, [
      { start: 0, text: "Hello there" },
      { start: 10, text: "two pointers" },
    ]);
  });

  it("joins cues that land on the same second", () => {
    const segments = segmentsFromSupadata({
      content: [
        { text: "One", offset: 10000 },
        { text: "two", offset: 10800 },
      ],
    });
    assert.deepEqual(segments, [{ start: 10, text: "One two" }]);
  });

  it("does not invent timestamps when the payload is plain text", () => {
    assert.deepEqual(segmentsFromSupadata({ content: "just a paragraph" }), []);
    assert.deepEqual(segmentsFromSupadata({}), []);
  });
});

describe("Supadata fetch policy", () => {
  it("asks for native mode before auto", () => {
    const calls = [];
    const fetchImpl = async (url) => {
      calls.push(String(url));
      if (String(url).includes("mode=native")) {
        return { ok: false, json: async () => ({}) };
      }
      return {
        ok: true,
        json: async () => ({ content: [{ text: "Hi", offset: 2500 }] }),
      };
    };
    return fetchSupadataTranscript("abc12345678", "key", fetchImpl).then((result) => {
      assert.equal(calls.length, 2);
      assert.match(calls[0], /mode=native/);
      assert.match(calls[1], /mode=auto/);
      assert.equal(result.mode, "auto");
      assert.deepEqual(result.segments, [{ start: 2, text: "Hi" }]);
      const native = transcriptRequestUrl("abc12345678", "native");
      assert.equal(native.searchParams.get("url"), "https://www.youtube.com/watch?v=abc12345678");
    });
  });

  it("skips the network when the key is missing, the cache is fresh, or the cap is hit", () => {
    const cached = { source: "supadata", segments: [{ start: 0, text: "saved" }] };
    assert.equal(shouldFetchTranscript({ apiKey: "", backfill: true, cached, calls: 0, max: 40 }), false);
    assert.equal(
      shouldFetchTranscript({ apiKey: "key", backfill: true, cached, calls: 0, max: 40 }),
      false,
    );
    assert.equal(
      shouldFetchTranscript({
        apiKey: "key",
        backfill: true,
        cached: { source: "approved-mock", segments: [{ start: 0, text: "old" }] },
        calls: 40,
        max: 40,
      }),
      false,
    );
  });

  it("backfill refetches non-supadata caches, and the daily run only fetches videos with no transcript", () => {
    const mock = { source: "approved-mock", segments: [{ start: 0, text: "old" }] };
    assert.equal(shouldFetchTranscript({ apiKey: "key", backfill: true, cached: mock, calls: 0, max: 40 }), true);
    assert.equal(shouldFetchTranscript({ apiKey: "key", backfill: false, cached: mock, calls: 0, max: 40 }), false);
    assert.equal(shouldFetchTranscript({ apiKey: "key", backfill: false, cached: null, calls: 0, max: 40 }), true);
  });
});
