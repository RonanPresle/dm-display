import type { MusicTrack } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { resolveCurrentTrack } from "./currentTrack";

const t = (id: string, videoId: string, world: string | null = null) => ({
  id,
  title: videoId,
  videoId,
  world,
});
const a: MusicTrack = t("/aaaaaaaaaaa", "aaaaaaaaaaa");

describe("resolveCurrentTrack", () => {
  it("returns null without a selection", () => {
    expect(resolveCurrentTrack([a], null)).toBeNull();
  });
  it("returns the fresh entry with the same id and video", () => {
    const fresh = { ...a, title: "Renamed" };
    expect(resolveCurrentTrack([fresh], a)).toBe(fresh);
  });
  it("follows the video when its duplicate suffix changes", () => {
    const b = t("/bbbbbbbbbbb", "bbbbbbbbbbb");
    const moved = t("/aaaaaaaaaaa~2", a.videoId);
    expect(resolveCurrentTrack([b, moved], a)).toBe(moved);
  });
  it("ignores the same video in another world", () => {
    expect(resolveCurrentTrack([t("w/0", a.videoId, "w")], a)).toBeNull();
  });
  it("returns null when the track was removed", () => {
    expect(
      resolveCurrentTrack([t("/ccccccccccc", "ccccccccccc")], a),
    ).toBeNull();
  });
});
