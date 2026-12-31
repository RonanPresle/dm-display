import { describe, expect, it } from "vitest";
import { countEntryUsage, type UsageData } from "./index.ts";

const npc = (
  stem: string,
  over: Partial<UsageData["npcs"][number]> = {},
  world = "eldoria",
): UsageData["npcs"][number] => ({
  id: `${world}/${stem}`,
  world,
  filename: `${stem}.json`,
  name: stem,
  talents: [],
  skills: [],
  weapons: [],
  abilities: [],
  equipment: [],
  ...over,
});
const data = (over: Partial<UsageData> = {}): UsageData => ({
  npcs: [],
  combatants: [],
  talents: [],
  states: [],
  qualities: [],
  skills: [],
  scenarios: [],
  ...over,
});
const sword = (skill: string, ...qualities: string[]) => ({
  name: "Sword",
  skill,
  qualities: qualities.map((id) => ({ id })),
});
const counts = (
  uses: Partial<ReturnType<typeof countEntryUsage>["uses"]> = {},
  links: Partial<ReturnType<typeof countEntryUsage>["links"]> = {},
) => ({
  uses: { npcs: 0, weapons: 0, combatants: 0, ...uses },
  links: { talents: 0, rules: 0, npcs: 0, scenarios: 0, ...links },
});

describe("countEntryUsage: uses", () => {
  it("counts once an NPC that lists a talent twice", () => {
    const npcs = [
      npc("a", { talents: [{ id: "grit" }, { id: "grit" }] }),
      npc("b", { talents: [{ id: "other" }] }),
    ];
    expect(
      countEntryUsage({ type: "talents", id: "grit" }, data({ npcs })),
    ).toEqual(counts({ npcs: 1 }));
  });

  it("counts the NPCs with a Skill and the weapons that use it", () => {
    const npcs = [
      npc("a", {
        skills: [{ id: "melee" }],
        weapons: [sword("melee"), sword("melee")],
      }),
      npc("b", { weapons: [sword("melee"), sword("ranged")] }),
    ];
    expect(
      countEntryUsage({ type: "skills", id: "melee" }, data({ npcs })),
    ).toEqual(counts({ npcs: 1, weapons: 3 }));
  });

  it("counts the weapons with a quality, each once", () => {
    const npcs = [
      npc("a", { weapons: [sword("melee", "pierce", "pierce")] }),
      npc("b", { weapons: [sword("melee", "pierce"), sword("melee")] }),
    ];
    expect(
      countEntryUsage({ type: "qualities", id: "pierce" }, data({ npcs })),
    ).toEqual(counts({ weapons: 2 }));
  });

  it("counts the Combatants with a state among their Conditions", () => {
    const combatants = [
      { npcId: "eldoria/a", conditions: ["prone", "dazed"] },
      { npcId: "eldoria/a", conditions: ["dazed"] },
    ];
    expect(
      countEntryUsage({ type: "states", id: "prone" }, data({ combatants })),
    ).toEqual(counts({ combatants: 1 }));
  });

  it("counts the Combatants of an NPC", () => {
    const a = npc("a");
    const combatants = [
      { npcId: a.id, conditions: [] },
      { npcId: a.id, conditions: [] },
      { npcId: "eldoria/b", conditions: [] },
    ];
    expect(
      countEntryUsage({ type: "npcs", npc: a }, data({ combatants })),
    ).toEqual(counts({ combatants: 2 }));
  });

  it("is all zeros for an entry nothing uses or cites", () => {
    expect(
      countEntryUsage(
        { type: "talents", id: "grit" },
        data({ npcs: [npc("a")] }),
      ),
    ).toEqual(counts());
  });
});

describe("countEntryUsage: links", () => {
  const cite = "See [[talents:grit]].";

  it("counts every Reference in talents, Rules, NPCs and Scenarios", () => {
    const all = data({
      talents: [
        {
          id: "other",
          name: "Other",
          description: { fr: cite, en: "[[Talents:Grit|so]]" },
        },
      ],
      states: [{ id: "s", name: "S", description: cite }],
      qualities: [{ id: "q", name: "Q", description: cite }],
      skills: [
        { id: "k", name: "K", characteristic: "brawn", description: cite },
        { id: "bare", name: "Bare", characteristic: "brawn" },
      ],
      npcs: [npc("a", { notes: `${cite} ${cite}` })],
      scenarios: [
        { world: "eldoria", markdown: cite },
        { world: "other", markdown: cite },
      ],
    });
    expect(countEntryUsage({ type: "talents", id: "grit" }, all)).toEqual(
      counts({}, { talents: 2, rules: 3, npcs: 2, scenarios: 2 }),
    );
  });

  it("skips a Reference in code, and one to the same id of another type", () => {
    const scenarios = [
      {
        world: "eldoria",
        markdown:
          "`[[talents:grit]]`\n\n```\n[[talents:grit]]\n```\n\n[[states:grit]]",
      },
    ];
    expect(
      countEntryUsage({ type: "talents", id: "grit" }, data({ scenarios })),
    ).toEqual(counts());
  });

  it("leaves out the entry's own text, which goes with it", () => {
    const own = { id: "grit", name: "Grit", description: cite };
    expect(
      countEntryUsage(
        { type: "talents", id: "grit" },
        data({ talents: [own] }),
      ),
    ).toEqual(counts());
    const prone = { id: "prone", name: "P", description: "[[states:prone]]" };
    expect(
      countEntryUsage(
        { type: "states", id: "prone" },
        data({ states: [prone] }),
      ),
    ).toEqual(counts());
    const a = npc("a", { notes: "[[npcs:a]]" });
    expect(
      countEntryUsage({ type: "npcs", npc: a }, data({ npcs: [a] })),
    ).toEqual(counts());
  });

  it("counts an NPC's links only in its own World's Scenario", () => {
    const scenarios = [
      { world: "eldoria", markdown: "[[npcs:gorak]] then [[npcs:Gorak|him]]" },
      { world: "other", markdown: "[[npcs:gorak]]" },
    ];
    const gorak = npc("Gorak");
    expect(
      countEntryUsage({ type: "npcs", npc: gorak }, data({ scenarios })),
    ).toEqual(counts({}, { scenarios: 2 }));
  });

  it("counts an Illustration's links in every Scenario", () => {
    const scenarios = [
      { world: "eldoria", markdown: "[[illustrations:map]]" },
      { world: "other", markdown: "[[illustrations:map]]" },
    ];
    expect(
      countEntryUsage(
        { type: "illustrations", id: "map" },
        data({ scenarios }),
      ),
    ).toEqual(counts({}, { scenarios: 2 }));
  });
});
