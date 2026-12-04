import { describe, expect, it } from "vitest";
import { scanMusicDataDir } from "./music-scanner.ts";

describe("scanMusicDataDir", () => {
  it("returns error when DATA_DIR is undefined or blank", async () => {
    const expected = { ok: false, error: "DATA_DIR is not configured" };
    expect(await scanMusicDataDir(undefined)).toEqual(expected);
    expect(await scanMusicDataDir("")).toEqual(expected);
    expect(await scanMusicDataDir("   ")).toEqual(expected);
  });
});
