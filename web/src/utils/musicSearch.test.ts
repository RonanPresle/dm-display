import type { MusicTrack } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { filterAndSortTracks, matchesTrackQuery } from "./musicSearch";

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

  it("matches a title typed without accents", () => {
    expect(
      matchesTrackQuery(track({ title: "Forêt éternelle" }), "foret"),
    ).toBe(true);
  });
});

describe("filterAndSortTracks", () => {
  it("keeps all tracks when activeWorld is empty", () => {
    const tracks = [
      track({ id: "global/0", title: "Ambience", world: null }),
      track({ id: "alpha/0", title: "Battle", world: "alpha" }),
      track({ id: "beta/0", title: "Camp", world: "beta" }),
    ];
    expect(filterAndSortTracks(tracks, "", "", "fr").map((t) => t.id)).toEqual([
      "global/0",
      "alpha/0",
      "beta/0",
    ]);
  });

  it("keeps global and matching world tracks when activeWorld is set", () => {
    const tracks = [
      track({ id: "global/0", title: "Ambience", world: null }),
      track({ id: "alpha/0", title: "Battle", world: "alpha" }),
      track({ id: "beta/0", title: "Camp", world: "beta" }),
    ];
    expect(
      filterAndSortTracks(tracks, "alpha", "", "fr").map((t) => t.id),
    ).toEqual(["global/0", "alpha/0"]);
  });

  it("filters tracks by search query", () => {
    const tracks = [
      track({ id: "global/0", title: "Quiet Tavern", world: null }),
      track({ id: "alpha/0", title: "Boss Battle", world: "alpha" }),
      track({ id: "beta/0", title: "Campfire", world: "beta" }),
    ];
    expect(
      filterAndSortTracks(tracks, "", "  battle ", "fr").map((t) => t.id),
    ).toEqual(["alpha/0"]);
  });

  it("orders global tracks before world tracks", () => {
    const tracks = [
      track({ id: "alpha/0", title: "Ambush", world: "alpha" }),
      track({ id: "global/0", title: "Zephyr", world: null }),
    ];
    expect(filterAndSortTracks(tracks, "", "", "fr").map((t) => t.id)).toEqual([
      "global/0",
      "alpha/0",
    ]);
  });

  it("sorts tracks alphabetically by title case-insensitively within each scope", () => {
    const tracks = [
      track({ id: "alpha/0", title: "tavern", world: "alpha" }),
      track({ id: "global/0", title: "Zephyr", world: null }),
      track({ id: "beta/0", title: "Ambush", world: "beta" }),
      track({ id: "global/1", title: "amber", world: null }),
      track({ id: "global/2", title: "Battle", world: null }),
    ];
    expect(filterAndSortTracks(tracks, "", "", "fr").map((t) => t.id)).toEqual([
      "global/1",
      "global/2",
      "global/0",
      "beta/0",
      "alpha/0",
    ]);
  });

  it("uses id as tie-breaker when titles match", () => {
    const tracks = [
      track({ id: "global/2", title: "Boss Theme", world: null }),
      track({ id: "global/1", title: "Boss Theme", world: null }),
    ];
    expect(filterAndSortTracks(tracks, "", "", "fr").map((t) => t.id)).toEqual([
      "global/1",
      "global/2",
    ]);
  });

  it("sorts accented titles with their base letter in the screen Language", () => {
    const tracks = [
      track({ id: "global/0", title: "Forêt", world: null }),
      track({ id: "global/1", title: "Éveil", world: null }),
      track({ id: "global/2", title: "Donjon", world: null }),
    ];
    expect(
      filterAndSortTracks(tracks, "", "", "fr").map((t) => t.title),
    ).toEqual(["Donjon", "Éveil", "Forêt"]);
  });
});
