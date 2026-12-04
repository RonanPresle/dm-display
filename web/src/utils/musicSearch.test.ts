import type { MusicTrack } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { matchesTrackQuery } from "./musicSearch";

const track = (overrides: Partial<MusicTrack> = {}): MusicTrack => ({
  id: "global/0",
  title: "Quiet Tavern Ambience",
  videoId: "dQw4w9WgXcQ",
  world: null,
  ...overrides,
});

describe("matchesTrackQuery", () => {
  it("returns false when query does not match track title", () => {
    expect(matchesTrackQuery(track(), "dungeon")).toBe(false);
  });

  it("matches all tracks when query is empty", () => {
    expect(matchesTrackQuery(track(), "")).toBe(true);
  });

  it("matches all tracks when query is whitespace-only", () => {
    expect(matchesTrackQuery(track(), "   \t ")).toBe(true);
  });

  it("matches a trimmed substring of track title", () => {
    expect(matchesTrackQuery(track(), "  Tavern ")).toBe(true);
  });

  it("matches track title case-insensitively", () => {
    expect(matchesTrackQuery(track(), "tAvErN")).toBe(true);
  });
});
