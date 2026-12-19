import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import {
  combatReducer,
  combatView,
  type CombatAction,
  type NpcsById,
} from "./combat";
import {
  EMPTY_COMBAT,
  standingMembers,
  type Combatant,
  type CombatState,
} from "./combatState";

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

const goblin = makeNpc({
  id: "goblin",
  name: "Goblin",
  type: "rival",
  woundThreshold: 5,
});
const skeleton = makeNpc({ id: "skeleton", name: "Skeleton" });

const add = (npc: NpcRecord, count = 1): CombatAction => ({
  type: "add",
  npc,
  count,
});
const ids = (state: CombatState) => state.combatants.map((c) => c.id);
const view = (state: CombatState, npcs: NpcsById = NO_NPCS) =>
  combatView(state, npcs);

describe("adding Combatants", () => {
  it("adds one empty NPC slot per card at the end, keeping the current slot", () => {
    const before: CombatState = {
      ...EMPTY_COMBAT,
      slots: [{ id: "pc-1", side: "pc", combatantId: null }],
      round: 2,
    };
    const state = run([add(goblin, 2)], NO_NPCS, before);
    expect(state.slots.map((s) => [s.side, s.combatantId])).toEqual([
      ["pc", null],
      ["npc", null],
      ["npc", null],
    ]);
    expect([state.currentSlot, state.round]).toEqual([0, 2]);
  });

  it("adds N Combatants with unique ids, snapshot fields and Token numbers", () => {
    const state = run([add(warlord, 2)]);
    expect(new Set(ids(state)).size).toBe(2);
    expect(state.combatants[0]).toMatchObject({
      npcId: "warlord",
      name: "Warlord",
      type: "nemesis",
      woundThreshold: 12,
      strainThreshold: 10,
      token: 1,
      wounds: 0,
      strain: 0,
      conditions: [],
      crits: [],
    });
    expect(state.combatants[1]?.token).toBe(2);
  });

  it("keeps a strain threshold for nemeses only, even when a rival has one", () => {
    const rival = { ...goblin, strainThreshold: 9 };
    const state = run([add(rival)]);
    expect(state.combatants[0]).not.toHaveProperty("strainThreshold");
    const live = npcsOf(rival);
    expect(view(state, live).combatants[0]).not.toHaveProperty(
      "strainThreshold",
    );
    const nemesis = run([add(warlord)]);
    const demoted = npcsOf({ ...goblin, id: "warlord" });
    expect(view(nemesis, demoted).combatants[0]).not.toHaveProperty(
      "strainThreshold",
    );
  });

  it("never reuses a Token number, across NPCs and after removals", () => {
    const first = run([add(goblin, 2)]);
    const next = run(
      [{ type: "remove", id: ids(first)[1]! }, add(warlord), add(goblin)],
      NO_NPCS,
      first,
    );
    expect(next.combatants.map((c) => `${c.npcId}#${c.token}`)).toEqual([
      "goblin#1",
      "warlord#3",
      "goblin#4",
    ]);
  });

  it("gives new Combatants the first unused palette colour, then cycles", () => {
    const colours = run([add(goblin, 10)]).combatants.map((c) => c.color);
    expect(colours).toEqual([
      "orange",
      "purple",
      "green",
      "yellow",
      "pink",
      "white",
      "blue",
      "brown",
      "orange",
      "purple",
    ]);
    const two = run([add(goblin, 2)]);
    const recoloured = run(
      [{ type: "color", id: ids(two)[0]!, color: "purple" }, add(goblin)],
      NO_NPCS,
      two,
    );
    expect(recoloured.combatants[2]?.color).toBe("orange");
  });

  it("floors fractional counts and ignores non-positive or non-finite counts", () => {
    const base = run([add(goblin)]);
    expect(run([add(goblin, 2.9)], NO_NPCS, base).combatants).toHaveLength(3);
    for (const bad of [0, -2, 0.5, Number.NaN, Infinity, -Infinity]) {
      expect(run([add(goblin, bad)], NO_NPCS, base)).toBe(base);
    }
  });

  it("makes one Minion group of N: one Combatant, one Token, one slot", () => {
    const state = run([add(skeleton, 3), add(skeleton, 2), add(goblin, 2)]);
    expect(state.combatants.map((c) => [c.token, c.members])).toEqual([
      [1, 3],
      [2, 2],
      [3, 1],
      [4, 1],
    ]);
    expect(state.slots).toHaveLength(4);
  });
});

describe("wounds and strain", () => {
  const two = run([add(warlord, 2)]);
  const [a] = ids(two);

  it("sets one Combatant's counter as a whole number, never below 0", () => {
    const hit = run([{ type: "wounds", id: a!, value: 4.8 }], NO_NPCS, two);
    expect(hit.combatants.map((c) => c.wounds)).toEqual([4, 0]);
    const healed = run([{ type: "wounds", id: a!, value: -3 }], NO_NPCS, hit);
    expect(healed.combatants[0]?.wounds).toBe(0);
    const strained = run(
      [{ type: "strain", id: a!, value: 6.7 }],
      NO_NPCS,
      two,
    );
    expect(strained.combatants.map((c) => c.strain)).toEqual([6, 0]);
  });

  it("ignores a non-finite value", () => {
    for (const value of [Number.NaN, Infinity, -Infinity]) {
      expect(run([{ type: "wounds", id: a!, value }], NO_NPCS, two)).toBe(two);
      expect(run([{ type: "strain", id: a!, value }], NO_NPCS, two)).toBe(two);
    }
  });

  it("caps counters at twice the threshold: snapshot, or live when loaded", () => {
    const at = (field: "wounds" | "strain", value: number, npcs: NpcsById) =>
      run([{ type: field, id: a!, value }], npcs, two).combatants[0]?.[field];
    expect([24, 25].map((v) => at("wounds", v, NO_NPCS))).toEqual([24, 24]);
    expect([20, 21].map((v) => at("strain", v, NO_NPCS))).toEqual([20, 20]);
    const live = npcsOf(raised);
    expect([40, 41].map((v) => at("wounds", v, live))).toEqual([40, 40]);
    expect([30, 31].map((v) => at("strain", v, live))).toEqual([30, 30]);
  });

  it("caps a Minion group at twice its pooled threshold", () => {
    const group = run([add(skeleton, 3)]);
    const id = ids(group)[0]!;
    const hit = run([{ type: "wounds", id, value: 31 }], NO_NPCS, group);
    expect(hit.combatants[0]?.wounds).toBe(30);
  });

  it("keeps strain at 0 for a Combatant without a strain threshold", () => {
    const rival = run([add(goblin)]);
    const id = ids(rival)[0]!;
    const next = run([{ type: "strain", id, value: 3 }], NO_NPCS, rival);
    expect(next.combatants[0]?.strain).toBe(0);
  });
});

describe("Critical injuries", () => {
  const grunt = makeNpc({ id: "grunt", name: "Grunt", woundThreshold: 4 });

  it("drops exactly one minion from any wound level, even on a threshold multiple", () => {
    const group = run([add(grunt, 5)]);
    const id = ids(group)[0]!;
    const standing = (value: number) => {
      const before = run([{ type: "wounds", id, value }], NO_NPCS, group);
      const after = run([{ type: "dropMinion", id }], NO_NPCS, before);
      return [before, after].map((s) => standingMembers(s.combatants[0]!));
    };
    expect([0, 4, 5, 8].map(standing)).toEqual([
      [5, 4],
      [5, 4],
      [4, 3],
      [4, 3],
    ]);
  });

  it("drops a minion against the live threshold", () => {
    const group = run([add(grunt, 3)]);
    const id = ids(group)[0]!;
    const live = npcsOf({ ...grunt, woundThreshold: 6 });
    const hit = run([{ type: "dropMinion", id }], live, group);
    expect(hit.combatants[0]).toMatchObject({ wounds: 7, woundThreshold: 4 });
  });

  it("ignores dropMinion on a Combatant that is not a Minion group", () => {
    const one = run([add(warlord)]);
    expect(run([{ type: "dropMinion", id: ids(one)[0]! }], NO_NPCS, one)).toBe(
      one,
    );
  });

  it("adds and heals a Critical injury on one Combatant only", () => {
    const two = run([add(warlord, 2)]);
    const [a, b] = ids(two);
    const hurt = run([{ type: "addCrit", id: a!, total: 42 }], NO_NPCS, two);
    expect(hurt.combatants[0]?.crits).toEqual([
      { id: expect.any(String), total: 42 },
    ]);
    expect(hurt.combatants[1]?.crits).toEqual([]);
    const critId = hurt.combatants[0]!.crits[0]!.id;
    const healed = run([{ type: "healCrit", id: a!, critId }], NO_NPCS, hurt);
    expect(healed.combatants[0]?.crits).toEqual([]);
    expect(healed.combatants[1]).toBe(two.combatants[1]);
    expect(ids(healed)[1]).toBe(b);
  });

  it("owes a Critical injury past the wound threshold until one is added", () => {
    const one = run([add(warlord)]);
    const id = ids(one)[0]!;
    const due = (value: number, npcs: NpcsById = NO_NPCS) =>
      view(run([{ type: "wounds", id, value }], npcs, one), npcs).critDue.has(
        id,
      );
    expect([12, 13].map((v) => due(v))).toEqual([false, true]);
    expect([20, 21].map((v) => due(v, npcsOf(raised)))).toEqual([false, true]);
    const hurt = run(
      [
        { type: "wounds", id, value: 13 },
        { type: "addCrit", id, total: 5 },
      ],
      NO_NPCS,
      one,
    );
    expect(view(hurt).critDue.has(id)).toBe(false);
  });

  it("never owes one for a rival or a Minion group", () => {
    const state = run([add(goblin), add(skeleton, 2)]);
    const hurt = run(
      ids(state).map((id) => ({ type: "wounds", id, value: 99 })),
      NO_NPCS,
      state,
    );
    expect(view(hurt).critDue.size).toBe(0);
  });
});

describe("colour, Conditions, selection and removal", () => {
  const two = run([add(warlord, 2)]);
  const [a, b] = ids(two);

  it("sets and clears one Combatant's colour", () => {
    const blue = run([{ type: "color", id: a!, color: "blue" }], NO_NPCS, two);
    expect(blue.combatants.map((c) => c.color)).toEqual(["blue", "purple"]);
    const none = run([{ type: "color", id: a!, color: null }], NO_NPCS, blue);
    expect(none.combatants[0]?.color).toBeNull();
  });

  it("adds a Condition to one Combatant at most once, and removes it", () => {
    const staggered: CombatAction = {
      type: "addCondition",
      id: a!,
      condition: "staggered",
    };
    const state = run(
      [
        staggered,
        staggered,
        { type: "addCondition", id: b!, condition: "staggered" },
        { type: "addCondition", id: a!, condition: "disoriented" },
        { type: "removeCondition", id: b!, condition: "staggered" },
      ],
      NO_NPCS,
      two,
    );
    expect(state.combatants.map((c) => c.conditions)).toEqual([
      ["staggered", "disoriented"],
      [],
    ]);
  });

  it("removes only the matching Combatant and clears its selection", () => {
    const picked = run([{ type: "select", id: b! }], NO_NPCS, two);
    const kept = run([{ type: "remove", id: a! }], NO_NPCS, picked);
    expect([ids(kept), kept.selectedCombatantId]).toEqual([[b], b]);
    const gone = run([{ type: "remove", id: b! }], NO_NPCS, kept);
    expect([ids(gone), gone.selectedCombatantId]).toEqual([[], null]);
  });

  it("clears the whole fight", () => {
    const picked = run([{ type: "select", id: a! }], NO_NPCS, two);
    expect(run([{ type: "clear" }], NO_NPCS, picked)).toEqual(EMPTY_COMBAT);
  });
});

const slot = (id: string, side: "pc" | "npc", combatantId: string | null) => ({
  id,
  side,
  combatantId,
});
const fighter = (id: string, wounds = 0): Combatant => ({
  id,
  npcId: "n",
  token: 1,
  name: "Garde",
  type: "rival",
  wounds,
  strain: 0,
  woundThreshold: 5,
  members: 1,
  color: null,
  conditions: [],
  crits: [],
});
const fight = (
  slots: CombatState["slots"],
  currentSlot = 0,
  round = 1,
  combatants = [fighter("c1"), fighter("c2"), fighter("c3")],
): CombatState => ({ ...EMPTY_COMBAT, combatants, slots, currentSlot, round });
const step = (state: CombatState, action: CombatAction) =>
  combatReducer(state, action, NO_NPCS);

describe("Initiative slots", () => {
  const three = [
    slot("a", "pc", null),
    slot("b", "npc", null),
    slot("c", "pc", null),
  ];
  const removed = (current: number, id: string) =>
    step(fight(three, current), { type: "removeSlot", id }).currentSlot;

  it("appends empty slots of the requested side", () => {
    const state = run([
      { type: "addSlot", side: "pc" },
      { type: "addSlot", side: "npc" },
    ]);
    expect(state.slots.map((s) => [s.side, s.combatantId])).toEqual([
      ["pc", null],
      ["npc", null],
    ]);
    expect(state.slots[0]!.id).not.toBe(state.slots[1]!.id);
  });

  it("switching a slot's side flips it and empties that slot only", () => {
    const state = fight([slot("a", "npc", "c1"), slot("b", "npc", "c2")]);
    const once = step(state, { type: "switchSlot", id: "a" });
    expect(once.slots).toEqual([slot("a", "pc", null), slot("b", "npc", "c2")]);
    const twice = step(once, { type: "switchSlot", id: "a" });
    expect(twice.slots[0]).toEqual(slot("a", "npc", null));
  });

  it("keeps the current slot on the same slot, or the nearest one left, on removal", () => {
    expect(removed(2, "a")).toBe(1);
    expect(removed(1, "c")).toBe(1);
    expect(removed(2, "c")).toBe(1);
    const last = step(fight([slot("a", "pc", null)]), {
      type: "removeSlot",
      id: "a",
    });
    expect([last.slots, last.currentSlot]).toEqual([[], 0]);
    const state = fight(three, 1);
    expect(step(state, { type: "removeSlot", id: "zzz" })).toBe(state);
  });

  it("removing a filled slot makes its Combatant not acted", () => {
    const state = step(fight([slot("a", "npc", "c1")]), {
      type: "removeSlot",
      id: "a",
    });
    expect(view(state).actedIds.has("c1")).toBe(false);
  });
});

describe("Rounds", () => {
  it("does nothing without slots", () => {
    expect(step(EMPTY_COMBAT, { type: "next" })).toBe(EMPTY_COMBAT);
  });

  it("moves to the next slot in the same Round", () => {
    const state = step(fight([slot("a", "pc", null), slot("b", "npc", null)]), {
      type: "next",
    });
    expect([state.currentSlot, state.round]).toEqual([1, 1]);
  });

  it("starts a new Round and empties every slot when wrapping, even on one slot", () => {
    const full = fight([slot("a", "npc", "c1"), slot("b", "npc", "c2")], 1, 3);
    const state = step(full, { type: "next" });
    expect([state.currentSlot, state.round]).toEqual([0, 4]);
    expect(state.slots.map((s) => s.combatantId)).toEqual([null, null]);
    const single = step(fight([slot("a", "pc", null)]), { type: "next" });
    expect(single.round).toBe(2);
  });

  it("reset keeps the slots but empties them, back to Round 1 on the first slot", () => {
    const state = step(
      {
        ...fight([slot("a", "npc", "c1"), slot("b", "pc", null)], 1, 5),
        nextToken: 4,
      },
      { type: "reset" },
    );
    expect(state.slots).toEqual([
      slot("a", "npc", null),
      slot("b", "pc", null),
    ]);
    expect([state.currentSlot, state.round, state.nextToken]).toEqual([
      0, 1, 4,
    ]);
  });
});

describe("playing in a slot", () => {
  it("fills the current NPC slot and moves to the next one", () => {
    const state = step(
      fight([slot("a", "npc", null), slot("b", "npc", null)]),
      {
        type: "fill",
        combatantId: "c1",
      },
    );
    expect([state.slots[0]!.combatantId, state.currentSlot]).toEqual(["c1", 1]);
    expect([...view(state).actedIds]).toEqual(["c1"]);
  });

  it("stays on the last slot when it is filled", () => {
    const state = step(fight([slot("a", "npc", null)]), {
      type: "fill",
      combatantId: "c1",
    });
    expect([
      state.slots[0]!.combatantId,
      state.currentSlot,
      state.round,
    ]).toEqual(["c1", 0, 1]);
  });

  it("only offers the current empty NPC slot to Combatants that are up and have not acted", () => {
    const open = fight([slot("a", "npc", "c1"), slot("b", "npc", null)], 1, 1, [
      fighter("c1"),
      fighter("c2"),
      fighter("c3", 6),
    ]);
    expect([...view(open).playableIds]).toEqual(["c2"]);
    for (const id of ["c1", "c3"]) {
      expect(step(open, { type: "fill", combatantId: id })).toBe(open);
    }
    const pc = fight([slot("a", "pc", null)]);
    expect(view(pc).playableIds.size).toBe(0);
    expect(step(pc, { type: "fill", combatantId: "c1" })).toBe(pc);
  });

  it("undo empties the slot and makes it current, so the Combatant has not acted", () => {
    const full = fight(
      [slot("a", "npc", "c1"), slot("b", "npc", "c2"), slot("c", "npc", null)],
      2,
    );
    const state = step(full, { type: "undo", slotId: "a" });
    expect(state.slots.map((s) => s.combatantId)).toEqual([null, "c2", null]);
    expect(state.currentSlot).toBe(0);
    expect(view(state).actedIds.has("c1")).toBe(false);
  });

  it("removing a Combatant empties the slots it filled, keeping the slots", () => {
    const full = fight([slot("a", "npc", "c1"), slot("b", "npc", "c2")], 1);
    const state = step(full, { type: "remove", id: "c1" });
    expect(state.slots).toEqual([
      slot("a", "npc", null),
      slot("b", "npc", "c2"),
    ]);
  });
});
