import { describe, expect, it } from "vitest";
import {
  extractNpcRuleRefs,
  extractRuleRefs,
  parseRuleMarkup,
  type Npc,
} from "./index.ts";

describe("rule markup parser", () => {
  it("returns a single text segment for plain text", () => {
    expect(parseRuleMarkup("Plain text")).toEqual([
      { kind: "text", text: "Plain text" },
    ]);
  });

  it("returns empty array for empty string", () => {
    expect(parseRuleMarkup("")).toEqual([]);
  });

  it("parses [[type:id]] refs with lowercase normalized slugs", () => {
    expect(parseRuleMarkup("Has [[Qualities:Pierce_1-A]] here")).toEqual([
      { kind: "text", text: "Has " },
      {
        kind: "ref",
        type: "qualities",
        id: "pierce_1-a",
        raw: "[[Qualities:Pierce_1-A]]",
      },
      { kind: "text", text: " here" },
    ]);
  });

  it("parses [[type:id|display]] preserving display verbatim", () => {
    expect(parseRuleMarkup("[[Qualities:Pierce|Pierce 2]]")).toEqual([
      {
        kind: "ref",
        type: "qualities",
        id: "pierce",
        display: "Pierce 2",
        raw: "[[Qualities:Pierce|Pierce 2]]",
      },
    ]);
  });

  it("keeps malformed or unmatched brackets as merged plain text", () => {
    const cases = [
      "[[foo]]",
      "[[:id]]",
      "[[type:]]",
      "[[type:id|]]",
      "[[type:id|   ]]",
      "[[type:id|a|b]]",
      "[[unclosed",
      "a]b",
      "[[bad space:id]]",
      "a [[type:id|   ]] b",
    ];
    for (const input of cases) {
      expect(parseRuleMarkup(input)).toEqual([{ kind: "text", text: input }]);
    }
  });

  it("recovers valid refs after stray brackets and forbids [ in display", () => {
    const ref = {
      kind: "ref",
      type: "qualities",
      id: "pierce",
      display: "Pierce 2",
      raw: "[[qualities:pierce|Pierce 2]]",
    };
    expect(parseRuleMarkup("[[broken [[qualities:pierce|Pierce 2]]")).toEqual([
      { kind: "text", text: "[[broken " },
      ref,
    ]);
    expect(parseRuleMarkup("[[a:b|x [[qualities:pierce]]")).toEqual([
      { kind: "text", text: "[[a:b|x " },
      {
        kind: "ref",
        type: "qualities",
        id: "pierce",
        raw: "[[qualities:pierce]]",
      },
    ]);
  });

  it("extracts only rule references without segment kind", () => {
    expect(
      extractRuleRefs("Uses [[qualities:pierce]] and [[states:stun|Stun 2]]."),
    ).toEqual([
      { type: "qualities", id: "pierce", raw: "[[qualities:pierce]]" },
      {
        type: "states",
        id: "stun",
        display: "Stun 2",
        raw: "[[states:stun|Stun 2]]",
      },
    ]);
  });

  it("extracts rule refs only from clarified NPC markup fields", () => {
    const npc: Npc = {
      name: "[[ignore:name]]",
      type: "rival",
      characteristics: { brawn: 2, agility: 2, intellect: 2, cunning: 2, willpower: 2, presence: 2 },
      soak: 3,
      woundThreshold: 10,
      defense: { melee: 0, ranged: 0 },
      skills: [{ name: "[[ignore:skill]]" }],
      talents: [{ name: "[[t:tn]]", description: "[[t:td]]" }],
      abilities: [{ name: "[[a:an]]", description: "[[a:ad]]" }],
      weapons: [{ name: "[[ignore:w]]", skill: "[[ignore:s]]", damage: 5, range: "[[ignore:r]]", qualities: ["[[q:p]]"] }],
      equipment: ["[[e:eq]]"],
      notes: "[[n:note]]",
    };
    expect(extractNpcRuleRefs(npc).map((r) => `${r.type}:${r.id}`)).toEqual([
      "t:tn", "t:td", "a:an", "a:ad", "q:p", "e:eq", "n:note",
    ]);
    expect(extractNpcRuleRefs({ ...npc, notes: undefined }).map((r) => r.id)).not.toContain("note");
  });
});
