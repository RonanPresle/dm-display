import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scanSkills } from "./skills-scanner.ts";

const dirs: string[] = [];
afterEach(async () => {
  const o = { recursive: true, force: true };
  for (const d of dirs.splice(0)) await fs.rm(d, o);
});

const FILE = "common/skills.json";
const SCHEMA = "../../schemas/skills.schema.json";
const athletics = {
  id: "athletics",
  name: { fr: "Athlétisme", en: "Athletics" },
  characteristic: "brawn",
};
const stealth = {
  id: "stealth",
  name: "Discrétion",
  characteristic: "agility",
};

/** A DATA_DIR whose `common/skills.json` holds `content` (raw text if a string). */
async function dataDir(content?: unknown) {
  const root = await fs.mkdtemp(join(tmpdir(), "dm-skills-"));
  dirs.push(root);
  await fs.mkdir(join(root, "common"), { recursive: true });
  if (content !== undefined) {
    const text =
      typeof content === "string" ? content : JSON.stringify(content);
    await fs.writeFile(join(root, FILE), text);
  }
  return root;
}
async function scan(content?: unknown) {
  const res = await scanSkills(await dataDir(content));
  if (!res.ok) throw new Error(res.error.code);
  return res.data;
}

describe("scanSkills", () => {
  it("returns the Skills of common/skills.json, $schema accepted", async () => {
    expect(
      await scan({ $schema: SCHEMA, entries: [athletics, stealth] }),
    ).toEqual({ skills: [athletics, stealth], warnings: [] });
  });

  it("gives an empty list, not an error, when skills.json is missing", async () => {
    expect(await scan()).toEqual({ skills: [], warnings: [] });
  });

  it("keeps the first of two Skills with the same id and warns on the second", async () => {
    const twin = { ...stealth, id: "athletics" };
    expect(await scan({ entries: [athletics, stealth, twin] })).toEqual({
      skills: [athletics, stealth],
      warnings: [
        {
          path: FILE,
          code: "duplicateSkillId",
          params: { field: "entries.2.id", id: "athletics" },
        },
      ],
    });
  });

  it("drops an invalid Skill with a warning on its field and keeps the rest", async () => {
    const bad = { ...stealth, characteristic: "luck" };
    const { skills, warnings } = await scan({ entries: [athletics, bad] });
    expect(skills).toEqual([athletics]);
    expect(warnings).toEqual([
      expect.objectContaining({
        path: FILE,
        params: expect.objectContaining({ field: "entries.1.characteristic" }),
      }),
    ]);
  });

  it("warns on bad JSON, on a top-level array and on a folder", async () => {
    expect((await scan("{")).warnings).toEqual([
      expect.objectContaining({ path: FILE, code: "invalidJson" }),
    ]);
    const array = await scan([athletics]);
    expect(array.skills).toEqual([]);
    expect(array.warnings).toHaveLength(1);
    const root = await dataDir();
    await fs.mkdir(join(root, FILE));
    expect(await scanSkills(root)).toEqual({
      ok: true,
      data: {
        skills: [],
        warnings: [{ path: FILE, code: "notAFile", params: {} }],
      },
    });
  });

  it("fails like every endpoint when DATA_DIR is not set", async () => {
    expect(await scanSkills(undefined)).toEqual({
      ok: false,
      error: { code: "dataDirNotConfigured", params: {} },
    });
  });
});
