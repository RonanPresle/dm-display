import { describe, expect, it } from "vitest";
import { createReferenceResolver, duplicateIds } from "./index.ts";

const both = (fr: string) => ({ fr, en: fr });
const staggered = {
  id: "staggered",
  name: both("Désorienté"),
  description: both("…"),
};
const pierce = {
  id: "pierce",
  name: both("Perforant"),
  description: both("…"),
};
const athletics = {
  id: "athletics",
  name: both("Athlétisme"),
  characteristic: "brawn" as const,
};

const rules = {
  states: [staggered],
  qualities: [pierce],
  skills: [athletics],
  talents: [],
};

describe("resolve: Rules", () => {
  it("resolves a state and a quality to their entry", () => {
    const r = createReferenceResolver(rules);
    expect(r.resolve("states", "staggered")).toEqual({
      kind: "rule",
      ruleType: "states",
      entry: staggered,
    });
    expect(r.resolve("qualities", "pierce")).toEqual({
      kind: "rule",
      ruleType: "qualities",
      entry: pierce,
    });
  });
});

describe("resolve: Skills, talents and misses", () => {
  it("resolves a Skill to a Rule entry carrying the Skill, its missing description empty", () => {
    const r = createReferenceResolver(rules);
    expect(r.resolve("skills", "athletics")).toEqual({
      kind: "rule",
      ruleType: "skills",
      entry: { id: "athletics", name: athletics.name, description: "" },
      skill: athletics,
    });
  });
  it("resolves a talent", () => {
    const talent = { id: "parry", name: both("Parade") };
    const r = createReferenceResolver({ ...rules, talents: [talent] });
    expect(r.resolve("talents", "parry")).toEqual({ kind: "talent", talent });
  });
  it("tells an unknown id of a known type from an unknown type", () => {
    const r = createReferenceResolver(rules);
    expect(r.resolve("states", "dazed")).toEqual({ kind: "unresolved" });
    expect(r.resolve("talents", "parry")).toEqual({ kind: "unresolved" });
    expect(r.resolve("spells", "fireball")).toEqual({ kind: "unknownType" });
  });
  it("matches ids written in any case, as markup is parsed lowercase", () => {
    const r = createReferenceResolver(rules);
    expect(r.resolve("States", "STAGGERED")).toMatchObject({
      kind: "rule",
      entry: staggered,
    });
  });
});

const gorak = { world: "valdor", filename: "Gorak-le-Rouge.json" };
const twinGorak = { world: "brume", filename: "gorak-le-rouge.json" };
const map = { id: "map", url: "/map.png" };
const portrait = { id: "portrait", url: "/a.png" };
const portraitTwin = { id: "portrait", url: "/b.png" };

const scenario = createReferenceResolver({
  ...rules,
  npcs: { world: "valdor", all: [twinGorak, gorak] },
  illustrations: [map, portrait, portraitTwin],
});

describe("resolve: NPCs and Illustrations", () => {
  it("resolves an NPC by its file name without extension, in lowercase", () => {
    expect(scenario.resolve("npcs", "gorak-le-rouge")).toEqual({
      kind: "npc",
      npc: gorak,
    });
    expect(scenario.resolve("npcs", "gorak-le-rouge.json")).toEqual({
      kind: "unresolved",
    });
  });
  it("resolves NPCs of the Scenario's World only", () => {
    const other = createReferenceResolver({
      ...rules,
      npcs: { world: "ailleurs", all: [gorak] },
    });
    expect(other.resolve("npcs", "gorak-le-rouge")).toEqual({
      kind: "unresolved",
    });
  });
  it("resolves an Illustration by id", () => {
    expect(scenario.resolve("illustrations", "map")).toEqual({
      kind: "illustration",
      illustration: map,
    });
  });
  it("leaves an Illustration id used twice unresolved (ADR 0004)", () => {
    expect(scenario.resolve("illustrations", "portrait")).toEqual({
      kind: "unresolved",
    });
  });
  it("treats NPCs and Illustrations as unknown types when not given", () => {
    const r = createReferenceResolver(rules);
    expect(r.resolve("npcs", "gorak-le-rouge")).toEqual({
      kind: "unknownType",
    });
    expect(r.resolve("illustrations", "map")).toEqual({ kind: "unknownType" });
  });
});

describe("duplicateIds", () => {
  it("names each id used more than once, once", () => {
    const ids = duplicateIds([portrait, map, portraitTwin, { id: "portrait" }]);
    expect([...ids]).toEqual(["portrait"]);
  });
});

describe("cited", () => {
  const text =
    "[[illustrations:map]] [[npcs:gorak-le-rouge]] [[illustrations:portrait]] [[illustrations:MAP|la carte]] [[npcs:inconnu]] [[states:staggered]]";
  it("lists the NPCs the text cites, resolvable only, in order of first mention", () => {
    expect(scenario.cited(text, "npcs")).toEqual([gorak]);
  });
  it("lists the Illustrations once each, leaving duplicate ids out", () => {
    const later =
      "[[illustrations:portrait]] [[illustrations:map]] [[illustrations:extra]] [[illustrations:map]]";
    const r = createReferenceResolver({
      ...rules,
      illustrations: [map, { id: "extra", url: "/e.png" }],
    });
    expect(r.cited(later, "illustrations")).toEqual([
      map,
      { id: "extra", url: "/e.png" },
    ]);
    expect(scenario.cited(text, "illustrations")).toEqual([map]);
  });
  it("cites nothing of a type it was not given", () => {
    expect(createReferenceResolver(rules).cited(text, "npcs")).toEqual([]);
  });
});

describe("unresolved", () => {
  it("lists each distinct Reference that does not resolve, with why", () => {
    const text =
      "[[states:staggered]] [[states:dazed]] [[STATES:Dazed|étourdi]] [[talents:parry]] [[spells:fireball]] [[illustrations:portrait]] [[npcs:gorak-le-rouge]]";
    expect(scenario.unresolved(text)).toEqual([
      { type: "states", id: "dazed", kind: "unresolved" },
      { type: "talents", id: "parry", kind: "unresolved" },
      { type: "spells", id: "fireball", kind: "unknownType" },
      { type: "illustrations", id: "portrait", kind: "unresolved" },
    ]);
  });
  it("reads several texts as one, without joining them into a Reference", () => {
    expect(
      scenario.unresolved([
        "[[states:dazed]]",
        "[[states:dazed]] [[states:",
        "x]]",
      ]),
    ).toEqual([{ type: "states", id: "dazed", kind: "unresolved" }]);
  });
});
