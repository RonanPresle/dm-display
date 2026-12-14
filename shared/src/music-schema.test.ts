import { describe, expect, it } from "vitest";
import {
  apiMusicResponseSchema,
  extractYoutubeVideoId,
  musicEntrySchema,
  musicFileSchema,
  musicTrackSchema,
} from "./index.ts";

const ID = "dQw4w9WgXcQ";
const track = { id: "g:0", title: "Tavern", videoId: ID, world: null };
const extract = extractYoutubeVideoId;
const ok = (
  s: { safeParse: (v: unknown) => { success: boolean } },
  v: unknown,
) => s.safeParse(v).success;

describe("extractYoutubeVideoId", () => {
  it("accepts a bare 11-character YouTube video id and trims whitespace", () => {
    expect(extract(ID)).toBe(ID);
    expect(extract(`  ${ID}  `)).toBe(ID);
    expect(extract("aB3_4-56789")).toBe("aB3_4-56789");
  });
  it("extracts video id from youtube.com watch URLs across allowed hosts", () => {
    const hosts =
      "youtube.com www.youtube.com m.youtube.com music.youtube.com".split(" ");
    for (const h of hosts)
      expect(extract(`https://${h}/watch?v=${ID}&t=42`)).toBe(ID);
    expect(extract(`http://www.youtube.com/watch?v=${ID}`)).toBe(ID);
  });
  it("extracts video id from youtu.be short URLs", () => {
    expect(extract(`https://youtu.be/${ID}`)).toBe(ID);
    expect(extract(`https://youtu.be/${ID}?si=abc&t=10`)).toBe(ID);
  });
  it("extracts video id from youtube.com embed and shorts URLs", () => {
    const urls = [
      `https://www.youtube.com/embed/${ID}`,
      `https://youtube.com/embed/${ID}?autoplay=1`,
      `https://www.youtube.com/shorts/${ID}`,
      `https://m.youtube.com/shorts/${ID}/`,
    ];
    for (const url of urls) expect(extract(url)).toBe(ID);
  });
  it("rejects non-YouTube hosts, unsafe schemes, invalid ids, and unsupported paths", () => {
    const badHosts =
      "evil.com evil-youtube.com youtube.com.evil.com sub.youtube.com".split(
        " ",
      );
    const bad = [
      "",
      "   ",
      ..."short 123456789012 invalid!id1".split(" "),
      ...badHosts.map((h) => `https://${h}/watch?v=${ID}`),
      `javascript:alert('${ID}')`,
      `ftp://youtube.com/watch?v=${ID}`,
      "https://youtube.com/watch?v=tooShort",
      "https://youtube.com/watch",
      `https://youtube.com/channel/${ID}`,
      `https://youtu.be/${ID}/extra`,
      `https://youtube.com/embed/${ID}/extra`,
    ];
    for (const url of bad) expect(extract(url)).toBeNull();
  });
});

describe("musicEntrySchema", () => {
  it("trims title and normalizes url to videoId", () => {
    const raw = { title: "  Tavern Ambience  ", url: `https://youtu.be/${ID}` };
    expect(musicEntrySchema.parse(raw)).toEqual({
      title: "Tavern Ambience",
      videoId: ID,
    });
  });
  it("rejects blank or missing title and invalid url", () => {
    expect(ok(musicEntrySchema, { title: "   ", url: ID })).toBe(false);
    expect(ok(musicEntrySchema, { url: ID })).toBe(false);
    const bad = musicEntrySchema.safeParse({
      title: "Track",
      url: `https://evil.com/watch?v=${ID}`,
    });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]?.path).toEqual(["url"]);
  });
});

describe("musicTrackSchema", () => {
  it("parses global and world-scoped tracks", () => {
    const worldTrack = { ...track, id: "fantasy:0", world: "fantasy" };
    expect(musicTrackSchema.parse(track)).toEqual(track);
    expect(musicTrackSchema.parse(worldTrack)).toEqual(worldTrack);
  });
  it("rejects invalid videoId or blank id, title, or world", () => {
    expect(ok(musicTrackSchema, { ...track, videoId: "bad" })).toBe(false);
    expect(ok(musicTrackSchema, { ...track, id: "  " })).toBe(false);
    expect(ok(musicTrackSchema, { ...track, title: "  " })).toBe(false);
    expect(ok(musicTrackSchema, { ...track, world: "  " })).toBe(false);
  });
});

describe("apiMusicResponseSchema", () => {
  it("validates /api/music payloads and rejects invalid tracks or missing warnings", () => {
    const payload = {
      tracks: [track],
      warnings: [{ path: "music.json", code: "invalidYoutubeUrl", params: {} }],
    };
    expect(apiMusicResponseSchema.parse(payload)).toEqual(payload);
    expect(ok(apiMusicResponseSchema, { tracks: [] })).toBe(false);
    const bad = { tracks: [{ ...track, videoId: "bad" }], warnings: [] };
    expect(ok(apiMusicResponseSchema, bad)).toBe(false);
  });
});

describe("musicFileSchema", () => {
  const file = { $schema: "../s.json", entries: [{ title: "T", url: ID }] };
  it("takes entries under an optional $schema, and no bare array", () => {
    expect(ok(musicFileSchema, file)).toBe(true);
    expect(ok(musicFileSchema, { entries: [] })).toBe(true);
    expect(ok(musicFileSchema, [file.entries[0]])).toBe(false);
    expect(ok(musicFileSchema, { entries: [{ title: "T", url: "no" }] })).toBe(
      false,
    );
  });
});
