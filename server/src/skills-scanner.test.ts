import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { OFFICIAL_SKILLS } from "@dm-display/shared";
import { scanSkills } from "./skills-scanner.ts";

const dirs: string[] = [];
afterEach(async () => {
  const o = { recursive: true, force: true };
  for (const d of dirs.splice(0)) await fs.rm(d, o);
});

const FILE = "common/skills.json";
const SCHEMA = "../../schemas/skills.schema.json";
const limbes = {
  id: "knowledge-limbes",
  name: { fr: "Connaissance (Limbes)", en: "Knowledge (Limbo)" },
  characteristic: "intellect",
  description: "Lore of the Limbo.",
};
const streetMagic = {
  id: "street-magic",
  name: "Magie des rues",
  characteristic: "cunning",
  description: "Hedge tricks.",
};
const official = [...OFFICIAL_SKILLS];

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
      await scan({ $schema: SCHEMA, entries: [limbes, streetMagic] }),
    ).toEqual({ skills: [...official, limbes, streetMagic], warnings: [] });
  });

  it("loads a Custom Skill without a description", async () => {
    const { description: _d, ...bare } = limbes;
    expect(await scan({ entries: [bare] })).toEqual({
      skills: [...official, bare],
      warnings: [],
    });
  });

  it("gives an empty list, not an error, when skills.json is missing", async () => {
    expect(await scan()).toEqual({ skills: official, warnings: [] });
  });

  it("keeps the first of two Skills with the same id and warns on the second", async () => {
    const twin = { ...streetMagic, id: "knowledge-limbes" };
    expect(await scan({ entries: [limbes, streetMagic, twin] })).toEqual({
      skills: [...official, limbes, streetMagic],
      warnings: [
        {
          path: FILE,
          code: "duplicateSkillId",
          params: { field: "entries.2.id", id: "knowledge-limbes" },
        },
      ],
    });
  });

  it("drops an invalid Skill with a warning on its field and keeps the rest", async () => {
    const bad = { ...streetMagic, characteristic: "luck" };
    const { skills, warnings } = await scan({ entries: [limbes, bad] });
    expect(skills).toEqual([...official, limbes]);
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
    const array = await scan([limbes]);
    expect(array.skills).toEqual(official);
    expect(array.warnings).toHaveLength(1);
    const root = await dataDir();
    await fs.mkdir(join(root, FILE));
    expect(await scanSkills(root)).toEqual({
      ok: true,
      data: {
        skills: official,
        warnings: [{ path: FILE, code: "notAFile", params: {} }],
      },
    });
  });

  it("drops a Custom Skill reusing an Official id with duplicateSkillId", async () => {
    const reuse = { ...streetMagic, id: "athletics" };
    expect(await scan({ entries: [reuse, streetMagic] })).toEqual({
      skills: [...official, streetMagic],
      warnings: [
        {
          path: FILE,
          code: "duplicateSkillId",
          params: { field: "entries.0.id", id: "athletics" },
        },
      ],
    });
  });

  it("fails like every endpoint when DATA_DIR is not set", async () => {
    expect(await scanSkills(undefined)).toEqual({
      ok: false,
      error: { code: "dataDirNotConfigured", params: {} },
    });
  });
});
