/**
 * Supadata transcript helpers. Offset values from the API are milliseconds.
 */

export function segmentsFromSupadata(payload) {
  const content = payload?.content;
  if (!Array.isArray(content)) return [];
  const cues = [];
  for (const cue of content) {
    const text = String(cue?.text || "")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) continue;
    const rawOffset = Number(cue.offset ?? cue.start);
    if (!Number.isFinite(rawOffset) || rawOffset < 0) continue;
    const start = Math.floor(rawOffset / 1000);
    const previous = cues[cues.length - 1];
    if (previous && previous.start === start) {
      if (!previous.text.endsWith(text)) previous.text = `${previous.text} ${text}`.trim();
      continue;
    }
    cues.push({ start, text });
  }
  return cues;
}

export function transcriptRequestUrl(videoId, mode) {
  const endpoint = new URL("https://api.supadata.ai/v1/transcript");
  endpoint.searchParams.set("url", `https://www.youtube.com/watch?v=${videoId}`);
  endpoint.searchParams.set("mode", mode);
  return endpoint;
}

/**
 * Native captions first, then auto. Returns null when nothing usable comes back.
 * `fetchImpl` is injectable for tests.
 */
export async function fetchSupadataTranscript(videoId, apiKey, fetchImpl = fetch) {
  if (!apiKey || !videoId) return null;
  for (const mode of ["native", "auto"]) {
    const response = await fetchImpl(transcriptRequestUrl(videoId, mode), {
      headers: { "x-api-key": apiKey },
    });
    if (!response.ok) continue;
    const payload = await response.json();
    const segments = segmentsFromSupadata(payload);
    if (segments.length) {
      return { segments, mode, lang: payload.lang || null };
    }
  }
  return null;
}

export function shouldFetchTranscript({ apiKey, backfill, cached, calls, max }) {
  if (!apiKey) return false;
  if (calls >= max) return false;
  if (cached?.source === "supadata" && Array.isArray(cached.segments) && cached.segments.length) {
    return false;
  }
  const hasSegments = Array.isArray(cached?.segments) && cached.segments.length > 0;
  if (backfill) return true;
  return !hasSegments;
}
