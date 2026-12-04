import { describe, expect, it } from "vitest";
import { extractYoutubeVideoId } from "./index.ts";

const ID = "dQw4w9WgXcQ";

describe("extractYoutubeVideoId", () => {
  it("accepts a bare 11-character YouTube video id and trims whitespace", () => {
    expect(extractYoutubeVideoId(ID)).toBe(ID);
    expect(extractYoutubeVideoId(`  ${ID}  `)).toBe(ID);
    expect(extractYoutubeVideoId("aB3_4-56789")).toBe("aB3_4-56789");
  });
});
