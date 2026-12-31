import type { MusicTrack } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { afterSave } from "./trackSelection";

const URL_A = "https://youtu.be/AAAAAAAAAAA";
const repeat: MusicTrack = {
  id: "/AAAAAAAAAAA~2",
  title: "Reprise",
  videoId: "AAAAAAAAAAA",
  world: null,
};
const draft = { title: "Coda", url: URL_A, world: null };

describe("afterSave", () => {
  it("stays on the same copy of a repeated video", () => {
    expect(afterSave(repeat, repeat, draft)).toEqual({
      ...repeat,
      title: "Coda",
    });
  });

  it("follows the track to its new video and scope", () => {
    const moved = {
      title: "Coda",
      url: "https://youtu.be/BBBBBBBBBBB",
      world: "eldoria",
    };
    expect(afterSave(repeat, repeat, moved)).toEqual({
      id: "eldoria/BBBBBBBBBBB",
      title: "Coda",
      videoId: "BBBBBBBBBBB",
      world: "eldoria",
    });
  });

  it("leaves another picked track alone", () => {
    const other = { ...repeat, id: "/AAAAAAAAAAA" };
    expect(afterSave(other, repeat, draft)).toBe(other);
  });
});
