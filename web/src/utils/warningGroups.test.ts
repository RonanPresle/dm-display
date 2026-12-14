import type { ValidationWarning } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { groupWarnings } from "./warningGroups";

const w = (path: string, code: string): ValidationWarning => ({
  path,
  code,
  params: {},
});

describe("groupWarnings", () => {
  it("groups warnings by file in first-seen order and counts files", () => {
    const groups = groupWarnings([
      w("worlds/a/npcs/x.json", "notAFile"),
      w("common/music.json", "invalidYoutubeUrl"),
      w("worlds/a/npcs/x.json", "unknownRule"),
    ]);
    expect(groups).toEqual([
      {
        path: "worlds/a/npcs/x.json",
        warnings: [
          w("worlds/a/npcs/x.json", "notAFile"),
          w("worlds/a/npcs/x.json", "unknownRule"),
        ],
      },
      {
        path: "common/music.json",
        warnings: [w("common/music.json", "invalidYoutubeUrl")],
      },
    ]);
  });

  it("gives no group for no warnings", () => {
    expect(groupWarnings([])).toEqual([]);
  });
});
