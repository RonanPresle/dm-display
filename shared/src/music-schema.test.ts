import { describe, expect, it } from "vitest";
import {
  apiMusicResponseSchema,
  extractYoutubeVideoId,
  musicEntrySchema,
  musicTrackSchema,
} from "./index.ts";

const ID = "dQw4w9WgXcQ";
const ok = (
  s: { safeParse: (v: unknown) => { success: boolean } },
  v: unknown,
) => s.safeParse(v).success;

describe("extractYoutubeVideoId", () => {
  it("accepts a bare 11-character YouTube video id and trims whitespace", () => {
    expect(extractYoutubeVideoId(ID)).toBe(ID);
    expect(extractYoutubeVideoId(`  ${ID}  `)).toBe(ID);
    expect(extractYoutubeVideoId("aB3_4-56789")).toBe("aB3_4-56789");
  });

  it("extracts video id from youtube.com watch URLs across allowed hosts", () => {
    const urls = [
      `https://youtube.com/watch?v=${ID}`,
      `https://www.youtube.com/watch?v=${ID}`,
      `https://m.youtube.com/watch?v=${ID}`,
      `https://music.youtube.com/watch?v=${ID}&list=PL123&t=42`,
      `http://www.youtube.com/watch?v=${ID}`,
    ];
    for (const url of urls) expect(extractYoutubeVideoId(url)).toBe(ID);
  });

  it("extracts video id from youtu.be short URLs", () => {
    expect(extractYoutubeVideoId(`https://youtu.be/${ID}`)).toBe(ID);
    expect(extractYoutubeVideoId(`https://youtu.be/${ID}?si=abc&t=10`)).toBe(
      ID,
    );
  });

  it("extracts video id from youtube.com embed and shorts URLs", () => {
    const urls = [
      `https://www.youtube.com/embed/${ID}`,
      `https://youtube.com/embed/${ID}?autoplay=1`,
      `https://www.youtube.com/shorts/${ID}`,
      `https://m.youtube.com/shorts/${ID}/`,
    ];
    for (const url of urls) expect(extractYoutubeVideoId(url)).toBe(ID);
  });

  it("rejects non-YouTube hosts, unsafe schemes, invalid ids, and unsupported paths", () => {
    const bad = [
      "",
      "   ",
      "short",
      "123456789012",
      "invalid!id1",
      `https://evil.com/watch?v=${ID}`,
      `https://evil-youtube.com/watch?v=${ID}`,
      `https://youtube.com.evil.com/watch?v=${ID}`,
      `https://sub.youtube.com/watch?v=${ID}`,
      `javascript:alert('${ID}')`,
      `ftp://youtube.com/watch?v=${ID}`,
      "https://youtube.com/watch?v=tooShort",
      "https://youtube.com/watch",
      `https://youtube.com/channel/${ID}`,
      `https://youtu.be/${ID}/extra`,
      `https://youtube.com/embed/${ID}/extra`,
    ];
    for (const url of bad) expect(extractYoutubeVideoId(url)).toBeNull();
  });
});

describe("musicEntrySchema", () => {
  it("trims title and normalizes url to videoId", () => {
    expect(
      musicEntrySchema.parse({
        title: "  Tavern Ambience  ",
        url: `https://youtu.be/${ID}`,
      }),
    ).toEqual({ title: "Tavern Ambience", videoId: ID });
  });

  it("rejects blank or missing title and invalid url", () => {
    expect(ok(musicEntrySchema, { title: "   ", url: ID })).toBe(false);
    expect(ok(musicEntrySchema, { url: ID })).toBe(false);
    const bad = musicEntrySchema.safeParse({
      title: "Track",
      url: "https://evil.com/watch?v=dQw4w9WgXcQ",
    });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]?.path).toEqual(["url"]);
  });
});

describe("musicTrackSchema", () => {
  it("parses global and world-scoped tracks", () => {
    const globalTrack = {
      id: "g:0",
      title: "Tavern",
      videoId: ID,
      world: null,
    };
    const worldTrack = {
      id: "fantasy:0",
      title: "Boss",
      videoId: ID,
      world: "fantasy",
    };
    expect(musicTrackSchema.parse(globalTrack)).toEqual(globalTrack);
    expect(musicTrackSchema.parse(worldTrack)).toEqual(worldTrack);
  });

  it("rejects invalid videoId or blank id, title, or world", () => {
    const valid = { id: "g:0", title: "Tavern", videoId: ID, world: null };
    expect(ok(musicTrackSchema, { ...valid, videoId: "bad" })).toBe(false);
    expect(ok(musicTrackSchema, { ...valid, id: "  " })).toBe(false);
    expect(ok(musicTrackSchema, { ...valid, title: "  " })).toBe(false);
    expect(ok(musicTrackSchema, { ...valid, world: "  " })).toBe(false);
  });
});

describe("apiMusicResponseSchema", () => {
  it("validates /api/music payloads and rejects invalid tracks or missing warnings", () => {
    const payload = {
      tracks: [{ id: "g:0", title: "Tavern", videoId: ID, world: null }],
      warnings: [{ world: "", filename: "music.json", message: "Bad URL" }],
    };
    expect(apiMusicResponseSchema.parse(payload)).toEqual(payload);
    expect(ok(apiMusicResponseSchema, { tracks: [] })).toBe(false);
    expect(
      ok(apiMusicResponseSchema, {
        tracks: [{ id: "g:0", title: "Tavern", videoId: "bad", world: null }],
        warnings: [],
      }),
    ).toBe(false);
  });
});
