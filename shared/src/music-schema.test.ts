import { describe, expect, it } from "vitest";
import { extractYoutubeVideoId } from "./index.ts";

const ID = "dQw4w9WgXcQ";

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
});
