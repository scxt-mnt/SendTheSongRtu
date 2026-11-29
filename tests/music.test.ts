// Run with: npm test   (uses node:test through tsx; nothing is added to package.json dependencies)
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { mapITunesTrack, mapITunesResults, deriveArtworkUrl } from "../src/services/music/music.mapper";
import { buildSearchUrl } from "../src/services/music/itunes";
import { searchSongs, normalizeQuery, isSearchable, _resetMusicServiceForTests } from "../src/services/music/music.service";
import { MusicSearchError } from "../src/services/music/music.types";

const ART = "https://is1-ssl.mzstatic.com/image/thumb/Music/v4/ab/cd/source/100x100bb.jpg";
const full = {
  trackId: 111, trackName: "Dahan-dahan", artistName: "Lio", collectionName: "Album One",
  artworkUrl100: ART, previewUrl: "https://audio-ssl.itunes.apple.com/p.m4a",
  trackViewUrl: "http://music.apple.com/ph/album/x?i=111", primaryGenreName: "Pop",
  releaseDate: "2020-01-02T08:00:00Z", trackTimeMillis: 215000,
};
const realFetch = globalThis.fetch;
let calls: string[] = [];
const respond = (body: unknown, status = 200) => async (input: RequestInfo | URL, init?: RequestInit) => {
  calls.push(String(input));
  if (init?.signal?.aborted) throw new DOMException("x", "AbortError");
  return new Response(JSON.stringify(body), { status });
};
beforeEach(() => { _resetMusicServiceForTests(); calls = []; globalThis.fetch = realFetch; });

test("builds an encoded search URL with the required parameters", () => {
  const u = new URL(buildSearchUrl("sundo & ulan?"));
  assert.equal(u.origin + u.pathname, "https://itunes.apple.com/search");
  assert.equal(u.searchParams.get("term"), "sundo & ulan?");
  assert.deepEqual(["entity", "media", "country", "limit"].map((k) => u.searchParams.get(k)), ["song", "music", "PH", "25"]);
  assert.ok(!u.search.includes("sundo & ulan"), "term must be percent-encoded");
});

test("maps a full track and derives 512px artwork", () => {
  const s = mapITunesTrack(full)!;
  assert.equal(s.id, "111");
  assert.equal(s.provider, "itunes");
  assert.equal(s.artwork, ART);
  assert.equal(s.artworkLarge, ART.replace("100x100bb", "512x512bb"));
  assert.equal(s.externalUrl, "https://music.apple.com/ph/album/x?i=111", "http is upgraded to https");
  assert.equal(s.duration, 215000);
});

test("handles missing artwork, preview and nulls", () => {
  const s = mapITunesTrack({ trackId: 5, trackName: "Bare", artistName: null, collectionName: null, previewUrl: null, artworkUrl100: null })!;
  assert.equal(s.artist, "Unknown artist");
  assert.equal(s.album, undefined);
  assert.equal(s.artwork, undefined);
  assert.equal(s.artworkLarge, undefined);
  assert.equal(s.previewUrl, undefined);
});

test("only rewrites artwork URLs of the known format", () => {
  assert.equal(deriveArtworkUrl("https://example.com/100x100bb.jpg", 512), undefined);
  assert.equal(deriveArtworkUrl("https://is1-ssl.mzstatic.com/image/cover.jpg", 512), undefined);
  assert.equal(deriveArtworkUrl("javascript:alert(1)", 512), undefined);
});

test("drops unusable results and duplicates", () => {
  const out = mapITunesResults([full, full, { trackName: "No id" }, { trackId: 9 }, null as never]);
  assert.equal(out.length, 1);
});

test("empty and one-character queries make no request", async () => {
  globalThis.fetch = respond({ results: [] }) as typeof fetch;
  assert.deepEqual(await searchSongs("  "), []);
  assert.deepEqual(await searchSongs("a"), []);
  assert.equal(calls.length, 0);
  assert.equal(isSearchable(" a "), false);
  assert.equal(normalizeQuery("  a   b "), "a b");
});

test("identical in-flight searches share one request, and repeats come from cache", async () => {
  globalThis.fetch = respond({ results: [full] }) as typeof fetch;
  const [a, b] = await Promise.all([searchSongs("Lio"), searchSongs("lio ")]);
  assert.equal(a.length, 1);
  assert.deepEqual(a, b);
  await searchSongs("LIO");
  assert.equal(calls.length, 1);
});

test("aborting the only caller cancels the request and rejects with AbortError", async () => {
  globalThis.fetch = ((_u: unknown, init?: RequestInit) =>
    new Promise((_r, rej) => init?.signal?.addEventListener("abort", () => rej(new DOMException("x", "AbortError"))))) as typeof fetch;
  const c = new AbortController();
  const p = searchSongs("slow song", { signal: c.signal });
  c.abort();
  await assert.rejects(p, (e: Error) => e.name === "AbortError");
});

test("one caller aborting does not cancel another caller's shared request", async () => {
  globalThis.fetch = respond({ results: [full] }) as typeof fetch;
  const c = new AbortController();
  const first = searchSongs("shared", { signal: c.signal });
  const second = searchSongs("shared");
  c.abort();
  await assert.rejects(first, (e: Error) => e.name === "AbortError");
  assert.equal((await second).length, 1);
});

test("maps HTTP, rate-limit and bad-payload failures to friendly errors, and does not cache them", async () => {
  for (const [status, body, kind] of [[500, {}, "http"], [429, {}, "rate_limit"], [200, { nope: 1 }, "bad_response"]] as const) {
    _resetMusicServiceForTests();
    globalThis.fetch = respond(body, status) as typeof fetch;
    await assert.rejects(searchSongs("fail"), (e: unknown) => e instanceof MusicSearchError && e.kind === kind);
  }
  globalThis.fetch = (async () => { throw new TypeError("Failed to fetch"); }) as typeof fetch;
  await assert.rejects(searchSongs("offline"), (e: unknown) => e instanceof MusicSearchError && e.kind === "network");
  globalThis.fetch = respond({ results: [full] }) as typeof fetch;
  assert.equal((await searchSongs("offline")).length, 1, "a failed search can be retried");
});
