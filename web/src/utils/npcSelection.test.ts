import type { NpcRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { selectionAfterWorldChange } from "./npcSelection";

const npc = (id: string, world: string) =>
  // A partial fake: only `id` and `world` are read.
  ({ id: `${world}/${id}`, world }) as NpcRecord;
const npcs = [npc("guard", "eldoria"), npc("mage", "frostholm")];

describe("selectionAfterWorldChange", () => {
  it("keeps the selection when the NPC is in the new World", () => {
    expect(selectionAfterWorldChange("eldoria/guard", npcs, "eldoria")).toBe(
      "eldoria/guard",
    );
  });

  it("clears it when the NPC is in another World", () => {
    expect(
      selectionAfterWorldChange("eldoria/guard", npcs, "frostholm"),
    ).toBeNull();
  });

  it("keeps it with no World selected", () => {
    expect(selectionAfterWorldChange("eldoria/guard", npcs, "")).toBe(
      "eldoria/guard",
    );
  });

  it("clears an unknown NPC under a World, and stays empty", () => {
    expect(selectionAfterWorldChange("gone/x", npcs, "eldoria")).toBeNull();
    expect(selectionAfterWorldChange(null, npcs, "eldoria")).toBeNull();
  });
});
