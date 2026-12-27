import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { npcSchema } from "@dm-display/shared";
import { afterEach, describe, expect, it } from "vitest";
import {
  createDocument,
  replaceDocument,
  trashDocument,
  trashedStems,
} from "./document-writer.ts";
import { canonicalJson } from "./writer.ts";
import { scanWorldNpcs } from "./scanner.ts";

const dirs: string[] = [];
afterEach(async () => {
  const o = { recursive: true, force: true };
  for (const d of dirs.splice(0)) await fs.rm(d, o);
});

const DIR = "worlds/alpha/npcs";
const FILE = `${DIR}/orc.json`;
const npc = (name: string) => ({
  name,
  type: "rival" as const,
  characteristics: {
    brawn: 2,
    agility: 2,
    intellect: 2,
    cunning: 2,
    willpower: 2,
    presence: 2,
  },
  soak: 2,
  woundThreshold: 10,
  defense: { melee: 0, ranged: 0 },
  skills: [],
  talents: [],
  abilities: [],
  weapons: [],
  equipment: [],
});

async function dataDir(content?: unknown) {
  const root = await fs.mkdtemp(join(tmpdir(), "dm-writer-"));
  dirs.push(root);
  await fs.mkdir(join(root, dirname(FILE)), { recursive: true });
  if (content !== undefined)
    await fs.writeFile(join(root, FILE), JSON.stringify(content));
  return root;
}
const text = (root: string, path = FILE) =>
  fs.readFile(join(root, path), "utf8");
const etagOf = async (root: string) => {
  const { npcs, etags } = await scanWorldNpcs(root, "alpha");
  return (npcs[0] && etags.get(npcs[0])) ?? "none";
};

describe("whole-document writes", () => {
  it("creates a canonical file, and never over an existing one", async () => {
    const root = await dataDir();
    const create = () => createDocument(root, FILE, npc("Orc"), npcSchema);
    expect(await create()).toEqual({ ok: true, etag: await etagOf(root) });
    expect(await text(root)).toBe(canonicalJson(npc("Orc")));
    expect(await create()).toEqual({ ok: false, code: "idTaken" });
  });

  it("replaces in schema order, keeping $schema only if there", async () => {
    const root = await dataDir({ extra: 1, ...npc("Orc"), $schema: "s" });
    const before = await etagOf(root);
    const result = await replaceDocument(
      root,
      FILE,
      { extra: 2, ...npc("Uruk") },
      npcSchema,
      before,
    );
    expect(result).toEqual({ ok: true, etag: await etagOf(root) });
    expect(await etagOf(root)).not.toBe(before);
    expect(await text(root)).toBe(
      canonicalJson({ $schema: "s", ...npc("Uruk") }),
    );
  });

  it("moves a deleted file, untouched, under .trash/", async () => {
    const root = await dataDir(npc("Orc"));
    const stored = await text(root);
    await trashDocument(root, FILE, await etagOf(root));
    await expect(text(root)).rejects.toThrow("ENOENT");
    expect(await text(root, `.trash/${FILE}`)).toBe(stored);
    expect(await trashedStems(root, DIR)).toEqual(new Set(["orc"]));
  });

  it("keeps earlier deletions of a file of the same name", async () => {
    const root = await dataDir();
    for (const name of ["First", "Second", "Third"]) {
      await createDocument(root, FILE, npc(name), npcSchema);
      await trashDocument(root, FILE, await etagOf(root));
    }
    const trashed = (file: string) => text(root, `.trash/${DIR}/${file}`);
    expect(await trashed("orc.json")).toBe(canonicalJson(npc("First")));
    expect(await trashed("orc-2.json")).toBe(canonicalJson(npc("Second")));
    expect(await trashed("orc-3.json")).toBe(canonicalJson(npc("Third")));
    // The suffixed names are taken too: an id is better skipped than reused.
    expect(await trashedStems(root, DIR)).toEqual(
      new Set(["orc", "orc-2", "orc-3"]),
    );
  });

  it("answers notFound or a stale ETag without writing", async () => {
    const root = await dataDir();
    expect(await trashDocument(root, FILE, "e")).toEqual({
      ok: false,
      code: "notFound",
    });
    await createDocument(root, FILE, npc("Orc"), npcSchema);
    const write = replaceDocument(root, FILE, npc("X"), npcSchema, "old");
    expect(await write).toEqual({
      ok: false,
      code: "preconditionFailed",
      etag: await etagOf(root),
    });
    expect(await text(root)).toBe(canonicalJson(npc("Orc")));
    expect(await trashedStems(root, DIR)).toEqual(new Set());
  });
});
