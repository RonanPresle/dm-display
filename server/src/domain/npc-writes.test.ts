import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { npcSchema, type Npc } from "@dm-display/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createNpc, deleteNpc, replaceNpc } from "./npc-writes.ts";

let root = "";
beforeEach(async () => {
  root = await fs.mkdtemp(join(tmpdir(), "dm-npc-"));
  await fs.mkdir(join(root, "worlds/eldoria"), { recursive: true });
});
afterEach(() => fs.rm(root, { recursive: true, force: true }));

const npc = (extra: object = {}): Npc =>
  npcSchema.parse({
    name: "Garde",
    type: "rival",
    characteristics: {
      brawn: 2,
      agility: 2,
      intellect: 2,
      cunning: 2,
      willpower: 2,
      presence: 2,
    },
    soak: 3,
    woundThreshold: 10,
    defense: { melee: 0, ranged: 0 },
    ...extra,
  });

const put = async (path: string, text = "{}") => {
  await fs.mkdir(join(root, dirname(path)), { recursive: true });
  await fs.writeFile(join(root, path), text);
};

const stemOf = async (value: Npc) => {
  const made = await createNpc(root, "eldoria", value);
  return made.ok ? made.stem : made.code;
};

describe("createNpc", () => {
  it("derives the stem from the French name, then English", async () => {
    const name = { fr: "Œil du guet", en: "Watch Eye" };
    expect(await stemOf(npc({ name }))).toBe("oeil-du-guet");
    expect(await stemOf(npc({ name: { en: "Watch Eye" } }))).toBe("watch-eye");
    expect(await stemOf(npc({ name: "???" }))).toBe("npc");
  });

  it("counts live and .trash/ stems of the World as taken", async () => {
    await put("worlds/eldoria/npcs/Garde.json", "not json");
    await put(".trash/worlds/eldoria/npcs/garde-2.json");
    await put(".trash/worlds/frostholm/npcs/garde-3.json");
    expect(await stemOf(npc())).toBe("garde-3");
    expect(await stemOf(npc())).toBe("garde-4");
  });

  it("never creates a World", async () => {
    const made = await createNpc(root, "nowhere", npc());
    expect(made).toEqual({ ok: false, code: "notFound" });
    await expect(fs.stat(join(root, "worlds/nowhere"))).rejects.toThrow(
      "ENOENT",
    );
  });

  it("writes nothing through a linked npcs folder", async () => {
    const outside = await fs.mkdtemp(join(tmpdir(), "dm-out-"));
    await fs.symlink(outside, join(root, "worlds/eldoria/npcs"));
    expect(await stemOf(npc())).toBe("forbidden");
    expect(await fs.readdir(outside)).toEqual([]);
    await fs.rm(outside, { recursive: true });
  });

  it("warns about unknown talent, Skill and quality ids", async () => {
    const weapon = {
      name: "Lame",
      skill: "no-weapon-skill",
      damage: 3,
      range: "engaged",
      qualities: [{ id: "no-quality" }],
    };
    const made = await createNpc(
      root,
      "eldoria",
      npc({
        skills: [{ id: "no-skill" }],
        talents: [{ id: "no-talent" }],
        weapons: [weapon],
      }),
    );
    expect(made.ok && made.warnings.map((w) => [w.code, w.params])).toEqual([
      ["unknownSkillId", { field: "skills.0.id", id: "no-skill" }],
      ["unknownTalentId", { field: "talents.0.id", id: "no-talent" }],
      ["unknownSkillId", { field: "weapons.0.skill", id: "no-weapon-skill" }],
      [
        "unknownQualityId",
        { field: "weapons.0.qualities.0.id", id: "no-quality" },
      ],
    ]);
  });
});

describe("replaceNpc and deleteNpc", () => {
  it("do not touch a file no read lists", async () => {
    await put("worlds/eldoria/npcs/broken.json");
    const missing = { ok: false, code: "notFound" };
    const gone = await deleteNpc(root, "eldoria", "broken", "x");
    expect(gone).toEqual(missing);
    const saved = await replaceNpc(root, "eldoria", "broken", npc(), "x");
    expect(saved).toEqual(missing);
  });

  it("keeps a deleted stem taken", async () => {
    const made = await createNpc(root, "eldoria", npc());
    if (!made.ok) throw new Error(made.code);
    expect(await deleteNpc(root, "eldoria", "garde", made.etag)).toEqual({
      ok: true,
    });
    expect(await stemOf(npc())).toBe("garde-2");
  });
});
