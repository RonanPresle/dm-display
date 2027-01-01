import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { OFFICIAL_SKILLS, OFFICIAL_TALENTS } from "@dm-display/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openContent, type Content } from "./content.ts";
import {
  illustrationEntryWarnings,
  ruleEntryWarnings,
  skillEntryWarnings,
  talentEntryWarnings,
} from "./entry-warnings.ts";
import { contentWarnings } from "./list-views.ts";
import { getNpc } from "./npcs.ts";

const cites = "See [[states:nope]].";
const talent = (id: string, description: string) => ({
  id,
  tier: 1,
  activation: "passive",
  ranked: false,
  name: id,
  description,
});
const skill = (id: string, description: string) => ({
  id,
  characteristic: "brawn",
  name: id,
  description,
});
const rule = (id: string, description: string) => ({
  id,
  name: id,
  description,
});
const illustration = (id: string) => ({
  id,
  file: "a.png",
  title: id,
  category: "map",
});
const npc = {
  name: "Guard",
  type: "minion",
  characteristics: {
    brawn: 1,
    agility: 1,
    intellect: 1,
    cunning: 1,
    willpower: 1,
    presence: 1,
  },
  soak: 1,
  woundThreshold: 5,
  defense: { melee: 0, ranged: 0 },
};

const files: Record<string, unknown> = {
  "common/talents.json": {
    entries: [talent("lost", cites), talent("fine", "ok")],
  },
  "common/skills.json": {
    entries: [skill("sail", cites), skill("swim", "ok")],
  },
  "common/rules/states.json": {
    entries: [rule("dazed", cites), rule("calm", "[[states:dazed]]")],
  },
  "common/illustrations.json": {
    entries: [illustration("twin"), illustration("solo")],
  },
  "worlds/w/illustrations.json": { entries: [illustration("twin")] },
  "worlds/w/npcs/bad.json": {
    ...npc,
    talents: [{ id: "ghost" }],
    notes: cites,
    portrait: "missing.png",
  },
  "worlds/w/npcs/good.json": npc,
};

let dataDir = "";
let content: Content;
beforeAll(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "dm-entry-"));
  for (const [path, body] of Object.entries(files)) {
    await mkdir(join(dataDir, dirname(path)), { recursive: true });
    await writeFile(join(dataDir, path), JSON.stringify(body));
  }
  for (const scope of ["common", join("worlds", "w")]) {
    await mkdir(join(dataDir, scope, "images"), { recursive: true });
    await writeFile(join(dataDir, scope, "images", "a.png"), "png");
  }
  content = openContent(dataDir);
});
afterAll(() => rm(dataDir, { recursive: true, force: true }));

const named = <T extends { id: string }>(
  items: readonly T[],
  id: string,
): T => {
  const item = items.find((i) => i.id === id);
  if (!item) throw new Error(`no ${id}`);
  return item;
};
const codes = (warnings: { code: string; path: string }[]) =>
  warnings.map((w) => [w.code, w.path]);

describe("entryWarnings", () => {
  it("warns a talent citing a missing Rule, and no other", async () => {
    const { items } = await content.talents();
    const of = async (id: string) =>
      codes(await talentEntryWarnings(content, [named(items, id)]));
    expect(await of("lost")).toEqual([["unknownRule", "common/talents.json"]]);
    expect(await of("fine")).toEqual([]);
    expect(await of(OFFICIAL_TALENTS[0]?.id ?? "")).toEqual([]);
  });

  it("warns a Skill whose description cites a missing Rule", async () => {
    const { items } = await content.skills();
    const of = async (id: string) =>
      codes(await skillEntryWarnings(content, [named(items, id)]));
    expect(await of("sail")).toEqual([["unknownRule", "common/skills.json"]]);
    expect(await of("swim")).toEqual([]);
    expect(await of(OFFICIAL_SKILLS[0]?.id ?? "")).toEqual([]);
  });

  it("warns a state whose description cites a missing Rule", async () => {
    const { states } = await content.rules();
    const of = async (id: string) =>
      codes(await ruleEntryWarnings(content, [named(states, id)]));
    expect(await of("dazed")).toEqual([
      ["unknownRule", "common/rules/states.json"],
    ]);
    expect(await of("calm")).toEqual([]);
  });

  it("warns an Illustration whose id is used twice", async () => {
    const { items } = await content.illustrations();
    const of = async (id: string) =>
      codes(await illustrationEntryWarnings(content, named(items, id)));
    expect(await of("twin")).toEqual([
      ["duplicateIllustrationId", "common/illustrations.json"],
    ]);
    expect(await of("solo")).toEqual([]);
  });

  it("warns an NPC's portrait, Reference and talent id, its own only", async () => {
    const of = async (stem: string) => {
      const got = await getNpc(content, "w", stem);
      return got.ok && codes(got.warnings);
    };
    const path = "worlds/w/npcs/bad.json";
    expect(await of("bad")).toEqual([
      ["portraitFileMissing", path],
      ["unknownRule", path],
      ["unknownTalentId", path],
    ]);
    expect(await of("good")).toEqual([]);
  });

  it("lists what each single entry warns about, once", async () => {
    expect(codes(await contentWarnings(content))).toEqual([
      ["unknownRule", "common/skills.json"],
      ["unknownRule", "common/rules/states.json"],
      ["unknownRule", "common/talents.json"],
      ["portraitFileMissing", "worlds/w/npcs/bad.json"],
      ["unknownRule", "worlds/w/npcs/bad.json"],
      ["unknownTalentId", "worlds/w/npcs/bad.json"],
      ["duplicateIllustrationId", "common/illustrations.json"],
      ["duplicateIllustrationId", "worlds/w/illustrations.json"],
    ]);
  });
});
