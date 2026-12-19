import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import {
  combatReducer,
  combatView,
  type CombatAction,
  type NpcsById,
} from "./combat";
import { EMPTY_COMBAT, type CombatState } from "./combatState";

function makeNpc(
  overrides: Partial<NpcRecord> & { id: string; name: string },
): NpcRecord {
  const { id, world = "fantasy", filename = `${id}.yaml`, ...npc } = overrides;
  const parsed = npcSchema.parse({
    type: "minion",
    characteristics: {
      brawn: 2,
      agility: 2,
      intellect: 2,
      cunning: 2,
      willpower: 2,
      presence: 2,
    },
    soak: 2,
    woundThreshold: 5,
    defense: { melee: 0, ranged: 0 },
    ...npc,
  });
  return { ...parsed, id, world, filename };
}

const warlord = makeNpc({
  id: "warlord",
  name: "Warlord",
  type: "nemesis",
  woundThreshold: 12,
  strainThreshold: 10,
});
const raised = { ...warlord, woundThreshold: 20, strainThreshold: 15 };

const NO_NPCS: NpcsById = new Map();
const npcsOf = (...npcs: NpcRecord[]): NpcsById =>
  new Map(npcs.map((n) => [n.id, n]));

const run = (
  actions: CombatAction[],
  npcs: NpcsById = NO_NPCS,
  from: CombatState = EMPTY_COMBAT,
): CombatState => actions.reduce((s, a) => combatReducer(s, a, npcs), from);

describe("live NPC thresholds", () => {
  it("lets a Nemesis play when its raised wound threshold keeps it up", () => {
    const joined = run([{ type: "add", npc: warlord, count: 1 }]);
    const id = joined.combatants[0]!.id;
    const live = npcsOf(raised);
    const hurt = run([{ type: "wounds", id, value: 15 }], live, joined);
    expect(combatView(hurt, live).playableIds.has(id)).toBe(true);
    const played = combatReducer(hurt, { type: "fill", combatantId: id }, live);
    expect(played.slots[0]?.combatantId).toBe(id);
    expect(combatView(played, live).actedIds.has(id)).toBe(true);
  });

  it("does the same for a raised strain threshold", () => {
    const joined = run([{ type: "add", npc: warlord, count: 1 }]);
    const id = joined.combatants[0]!.id;
    const live = npcsOf(raised);
    const strained = run([{ type: "strain", id, value: 12 }], live, joined);
    expect(combatView(strained, live).playableIds.has(id)).toBe(true);
    const played = run([{ type: "fill", combatantId: id }], live, strained);
    expect(played.slots[0]?.combatantId).toBe(id);
  });

  it("falls back to the snapshot when the NPC is no longer loaded", () => {
    const joined = run([{ type: "add", npc: warlord, count: 1 }]);
    const id = joined.combatants[0]!.id;
    const hurt = run([{ type: "wounds", id, value: 13 }], NO_NPCS, joined);
    expect(combatView(hurt, NO_NPCS).playableIds.has(id)).toBe(false);
    expect(run([{ type: "fill", combatantId: id }], NO_NPCS, hurt)).toBe(hurt);
  });

  it("stores the snapshot, not the live thresholds", () => {
    const joined = run([{ type: "add", npc: warlord, count: 1 }]);
    const id = joined.combatants[0]!.id;
    const live = npcsOf({ ...raised, name: "High Warlord" });
    const hurt = run([{ type: "wounds", id, value: 15 }], live, joined);
    expect(hurt.combatants[0]).toMatchObject({
      name: "Warlord",
      woundThreshold: 12,
      strainThreshold: 10,
      wounds: 15,
    });
    expect(combatView(hurt, live).combatants[0]).toMatchObject({
      name: "High Warlord",
      woundThreshold: 20,
    });
  });
});
