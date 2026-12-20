import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { OFFICIAL_SKILLS } from "@dm-display/shared";
import { openContent } from "./content.ts";

const dirs: string[] = [];
afterEach(async () => {
  for (const d of dirs.splice(0)) await rm(d, { recursive: true, force: true });
});

/** A DATA_DIR holding `files` (path → JSON value), relative to it. */
async function dataDir(files: Record<string, unknown>) {
  const root = await mkdtemp(join(tmpdir(), "dm-content-"));
  dirs.push(root);
  await write(root, files);
  return root;
}
async function write(root: string, files: Record<string, unknown>) {
  for (const [path, v] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), JSON.stringify(v));
  }
}

const skill = (id: string) => ({ id, name: id, characteristic: "cunning" });
const rule = (id: string) => ({ id, name: id, description: "D" });
const talent = (id: string, tier: number) => ({
  ...rule(id),
  tier,
  activation: "passive",
  ranked: false,
});

const map = (id: string) => ({ id, file: "m.png", title: id, category: "map" });
const npc = {
  name: "Guard",
  type: "rival",
  characteristics: Object.fromEntries(
    "brawn,agility,intellect,cunning,willpower,presence"
      .split(",")
      .map((k) => [k, 2]),
  ),
  soak: 3,
  woundThreshold: 10,
  defense: { melee: 1, ranged: 0 },
};

describe("openContent", () => {
  it("gives each Custom Skill its file, and Official ones none", async () => {
    const root = await dataDir({
      "common/skills.json": { entries: [skill("street-magic")] },
    });
    const skills = await openContent(root).skills();
    const files = skills.items.map((s) => skills.fileOf(s));
    expect(files).toEqual([
      ...OFFICIAL_SKILLS.map(() => undefined),
      "common/skills.json",
    ]);
  });

  it("gives each Custom talent the file it was read from", async () => {
    const root = await dataDir({
      "common/talents/a.json": { entries: [talent("hb", 1)] },
      "common/talents/b.json": { entries: [talent("hb2", 2)] },
    });
    const talents = await openContent(root).talents();
    const files = talents.items
      .filter((t) => t.isCustom)
      .map((t) => [t.id, talents.fileOf(t)]);
    expect(files).toEqual([
      ["hb", "common/talents/a.json"],
      ["hb2", "common/talents/b.json"],
    ]);
    const grit = talents.items.find((t) => t.id === "grit");
    expect(grit && talents.fileOf(grit)).toBeUndefined();
  });

  it("gives each Custom Rule its rule file, Official Rules first", async () => {
    const root = await dataDir({
      "common/rules/States.json": { entries: [rule("dazed")] },
      "common/rules/qualities.json": { entries: [rule("keen")] },
    });
    const rules = await openContent(root).rules();
    const last = <T>(l: T[]) => l.at(-1);
    const [state, quality] = [last(rules.states), last(rules.qualities)];
    expect([state?.id, quality?.id]).toEqual(["dazed", "keen"]);
    expect([state, quality].map((r) => r && rules.fileOf(r))).toEqual([
      "common/rules/States.json",
      "common/rules/qualities.json",
    ]);
    expect(rules.items).toEqual([...rules.states, ...rules.qualities]);
    const staggered = rules.states.find((r) => r.id === "staggered");
    expect(staggered && rules.fileOf(staggered)).toBeUndefined();
  });

  it("gives each NPC its file and each Illustration its catalog", async () => {
    const root = await dataDir({
      "worlds/alpha/npcs/guard.json": npc,
      "worlds/alpha/illustrations.json": { entries: [map("gate")] },
      "worlds/alpha/images/m.png": "",
      "common/illustrations.json": { entries: [map("world")] },
      "common/images/m.png": "",
    });
    const content = openContent(root);
    const [npcs, illustrations] = await Promise.all([
      content.npcs(),
      content.illustrations(),
    ]);
    expect(npcs.items.map((n) => [n.id, npcs.fileOf(n)])).toEqual([
      ["alpha/guard", "worlds/alpha/npcs/guard.json"],
    ]);
    expect(
      illustrations.items.map((i) => [i.id, illustrations.fileOf(i)]),
    ).toEqual([
      ["world", "common/illustrations.json"],
      ["gate", "worlds/alpha/illustrations.json"],
    ]);
  });

  it("reads DATA_DIR once: a later edit shows only in a new Content", async () => {
    const files = (id: string) => ({
      "common/skills.json": { entries: [skill(id)] },
      "common/talents/a.json": { entries: [talent(id, 1)] },
      "common/rules/states.json": { entries: [rule(id)] },
    });
    const root = await dataDir(files("before"));
    const content = openContent(root);
    const ids = async (c = content) => {
      const [s, t, r] = await Promise.all([c.skills(), c.talents(), c.rules()]);
      return [s.items, t.items, r.states].map((l) =>
        l.some((e) => e.id === "after"),
      );
    };
    expect(await ids()).toEqual([false, false, false]);
    await write(root, files("after"));
    expect(await ids()).toEqual([false, false, false]);
    expect(await ids(openContent(root))).toEqual([true, true, true]);
  });
});
