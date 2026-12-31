import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { OFFICIAL_TALENTS, type Talent } from "@dm-display/shared";
import { afterEach, describe, expect, it } from "vitest";
import { TALENTS } from "./catalog-resource.ts";
import { createEntry, deleteEntry, replaceEntryOf } from "./catalog-writes.ts";

let root = "";
afterEach(() => fs.rm(root, { recursive: true, force: true }));

const FILE = "common/talents.json";
const official = OFFICIAL_TALENTS[0]?.id ?? "";
const talent = (name: string): Omit<Talent, "id"> => ({
  tier: 1,
  activation: "passive",
  ranked: false,
  name,
  description: "d",
});

async function dataDir(files: Record<string, string[]> = {}) {
  root = await fs.mkdtemp(join(tmpdir(), "dm-writes-"));
  for (const [path, ids] of Object.entries(files)) {
    await fs.mkdir(join(root, dirname(path)), { recursive: true });
    const entries = ids.map((id) => ({ id, ...talent(id) }));
    await fs.writeFile(join(root, path), JSON.stringify({ entries }));
  }
  return root;
}
const create = async (name: string) => {
  const made = await createEntry(TALENTS, root, talent(name));
  return made.entity.id;
};
const stored = async (id: string) => {
  const content = JSON.parse(await fs.readFile(join(root, FILE), "utf8"));
  return content.entries.find((e: { id: string }) => e.id === id);
};

describe("createEntry", () => {
  it("derives the id from the French name, in a catalog it creates", async () => {
    await dataDir();
    const name = { fr: "Œil vif", en: "Keen Eye" };
    const made = await createEntry(TALENTS, root, { ...talent("x"), name });
    expect(made).toMatchObject({ entity: { id: "oeil-vif" }, warnings: [] });
    expect(await stored("oeil-vif")).toMatchObject({ name });
  });

  it("uses the English name when there is no French one", async () => {
    await dataDir();
    const name = { en: "Keen Eye" };
    const made = await createEntry(TALENTS, root, { ...talent("x"), name });
    expect(made.entity.id).toBe("keen-eye");
  });

  it("suffixes -2 then -3 over live and deleted ids", async () => {
    await dataDir({ [FILE]: ["aim"], [`.trash/${FILE}`]: ["aim-2"] });
    expect(await create("Aim")).toBe("aim-3");
    expect(await create("Aim")).toBe("aim-4");
  });

  it("never takes an Official id", async () => {
    await dataDir();
    expect(await create(official)).toBe(`${official}-2`);
  });

  it("gives two concurrent creations two ids", async () => {
    await dataDir();
    const ids = await Promise.all([create("Aim"), create("Aim")]);
    expect(ids.sort()).toEqual(["aim", "aim-2"]);
  });

  it("warns about an unresolved Reference, and still saves", async () => {
    await dataDir();
    const value = { ...talent("Aim"), description: "[[states:nope]]" };
    const made = await createEntry(TALENTS, root, value);
    expect(made.warnings).toMatchObject([{ path: FILE, code: "unknownRule" }]);
    expect(await stored("aim")).toBeDefined();
  });
});

describe("replaceEntryOf and deleteEntry", () => {
  const writes = {
    replaceEntryOf: (id: string, etag: string) =>
      replaceEntryOf(TALENTS, root, { id, ...talent("New") }, etag, undefined),
    deleteEntry: (id: string, etag: string) =>
      deleteEntry(TALENTS, root, id, etag, undefined),
  };

  it.each(Object.entries(writes))(
    "%s refuses an Official, an unknown and a stale entry",
    async (_, write) => {
      await dataDir({ [FILE]: ["aim"] });
      expect(await write(official, "e")).toEqual({
        ok: false,
        code: "officialReadOnly",
      });
      expect(await write("nope", "e")).toEqual({ ok: false, code: "notFound" });
      expect(await write("aim", "e")).toMatchObject({
        ok: false,
        code: "preconditionFailed",
        etag: expect.stringMatching(/^[0-9a-f]{64}$/),
      });
      expect(await stored("aim")).toMatchObject({ name: "aim" });
    },
  );

  it("gives a new ETag that the next write accepts", async () => {
    await dataDir();
    const made = await createEntry(TALENTS, root, talent("Aim"));
    const saved = await writes.replaceEntryOf("aim", made.etag);
    if (!saved.ok) throw new Error(saved.code);
    expect(saved.etag).not.toBe(made.etag);
    expect(await writes.deleteEntry("aim", saved.etag)).toEqual({
      ok: true,
    });
  });

  it("keeps a deleted id taken", async () => {
    await dataDir();
    const made = await createEntry(TALENTS, root, talent("Aim"));
    await deleteEntry(TALENTS, root, "aim", made.etag, undefined);
    expect(await create("Aim")).toBe("aim-2");
  });
});
