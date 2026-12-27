import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { illustrationEntrySchema, talentSchema } from "@dm-display/shared";
import { afterEach, describe, expect, it } from "vitest";
import { readCatalogFile } from "./catalog-file.ts";
import {
  appendEntry,
  everyEntry,
  removeEntry,
  replaceEntries,
  replaceEntry,
  trashEntry,
  trashedIds,
} from "./catalog-writer.ts";
import { hasImage, readIllustrations } from "./illustrations-scanner.ts";
import { COMMON_SCOPE } from "./layout.ts";
import { fileEtag } from "./etag.ts";
import { canonicalJson } from "./writer.ts";

const dirs: string[] = [];
afterEach(async () => {
  const o = { recursive: true, force: true };
  for (const d of dirs.splice(0)) await fs.rm(d, o);
});

const FILE = "common/talents.json";
const talent = (id: string, name = id) => ({
  id,
  tier: 1,
  activation: "passive" as const,
  ranked: false,
  name,
  description: "d",
});
// Out of schema order, with a key the schema does not know.
const messy = { note: "kept", name: "A", id: "a", tier: 9 };
const catalog = (...entries: unknown[]) => ({
  $schema: "../s.json",
  label: "Mine",
  entries,
});

async function dataDir(content?: unknown) {
  const root = await fs.mkdtemp(join(tmpdir(), "dm-writer-"));
  dirs.push(root);
  await fs.mkdir(join(root, dirname(FILE)), { recursive: true });
  if (content !== undefined) {
    const text = typeof content === "string" ? content : canonicalJson(content);
    await fs.writeFile(join(root, FILE), text);
  }
  return root;
}
const text = (root: string, path = FILE) =>
  fs.readFile(join(root, path), "utf8");
const etagOf = async (root: string, id: string) => {
  const { entries } = await readCatalogFile(root, FILE, talentSchema);
  return entries.find((e) => e.value.id === id)?.etag ?? "none";
};

const target = (dataDir: string, id: string, expected: string) => ({
  dataDir,
  relPath: FILE,
  id,
  schema: talentSchema,
  shows: everyEntry,
  expected,
});

describe("catalog entry writes", () => {
  it("replaces one entry in schema order, keeping all the rest", async () => {
    const root = await dataDir(catalog(messy, talent("b")));
    const b = await etagOf(root, "b");
    const edited = { extra: 1, ...talent("b", "New") };
    const result = await replaceEntry(target(root, "b", b), edited);
    expect(result).toEqual({ ok: true, etag: await etagOf(root, "b") });
    expect(await text(root)).toBe(
      canonicalJson(catalog(messy, talent("b", "New"))),
    );
  });

  it("changes an entry's ETag only when that entry changes", async () => {
    const root = await dataDir(catalog(talent("a"), talent("b")));
    const [a, b] = [await etagOf(root, "a"), await etagOf(root, "b")];
    await replaceEntry(target(root, "b", b), talent("b", "B2"));
    expect(await etagOf(root, "a")).toBe(a);
    expect(await etagOf(root, "b")).not.toBe(b);
  });

  it("lets one of two concurrent replaces with one ETag win", async () => {
    const root = await dataDir(catalog(talent("a")));
    const etag = await etagOf(root, "a");
    const write = (name: string) =>
      replaceEntry(target(root, "a", etag), talent("a", name));
    const results = await Promise.all([write("x"), write("y")]);
    expect(results[0].ok).toBe(true);
    expect(results[1]).toEqual({
      ok: false,
      code: "preconditionFailed",
      etag: await etagOf(root, "a"),
    });
  });

  it("creates a missing catalog, and keeps concurrent appends", async () => {
    const root = await dataDir();
    await Promise.all(
      ["a", "b"].map((id) => appendEntry(root, FILE, talent(id), talentSchema)),
    );
    expect(await text(root)).toBe(
      canonicalJson({ entries: [talent("a"), talent("b")] }),
    );
  });

  it("does not append an id already in the file, even on a bad entry", async () => {
    const root = await dataDir(catalog(messy));
    expect(await appendEntry(root, FILE, talent("a"), talentSchema)).toEqual({
      ok: false,
      code: "idTaken",
    });
  });

  it("removes one entry without trashing it", async () => {
    const root = await dataDir(catalog(talent("a"), talent("b")));
    const etag = await etagOf(root, "a");
    await removeEntry(target(root, "a", etag));
    expect(await text(root)).toBe(canonicalJson(catalog(talent("b"))));
    expect(await trashedIds(root, FILE)).toEqual(new Set());
  });

  it("appends a deleted entry, as stored, to the mirrored catalog", async () => {
    const stored = { ...talent("a"), note: "kept" };
    const root = await dataDir(catalog(stored, talent("b")));
    for (const id of ["a", "b"]) {
      await trashEntry(target(root, id, await etagOf(root, id)));
    }
    expect(await text(root)).toBe(canonicalJson(catalog()));
    expect(await text(root, `.trash/${FILE}`)).toBe(
      canonicalJson({ entries: [stored, talent("b")] }),
    );
    expect(await trashedIds(root, FILE)).toEqual(new Set(["a", "b"]));
  });

  it("answers notFound or a stale ETag without writing", async () => {
    const content = catalog(talent("a"));
    const root = await dataDir(content);
    expect(await trashEntry(target(root, "z", "e"))).toEqual({
      ok: false,
      code: "notFound",
    });
    expect(await trashEntry(target(root, "a", "e"))).toEqual({
      ok: false,
      code: "preconditionFailed",
      etag: await etagOf(root, "a"),
    });
    expect(await text(root)).toBe(canonicalJson(content));
    expect(await trashedIds(root, FILE)).toEqual(new Set());
  });

  it("never overwrites a catalog it cannot read", async () => {
    const root = await dataDir("{ broken");
    await expect(
      appendEntry(root, FILE, talent("a"), talentSchema),
    ).rejects.toMatchObject({ warning: { code: "invalidJson" } });
    expect(await text(root)).toBe("{ broken");
  });

  it("replaces a whole list, keeping the other top-level keys", async () => {
    const root = await dataDir(catalog(talent("a")));
    const bytes = await fs.readFile(join(root, FILE));
    const list = [talent("c"), talent("b")];
    const write = () =>
      replaceEntries(root, FILE, list, talentSchema, fileEtag(bytes));
    expect((await write()).ok).toBe(true);
    expect(await text(root)).toBe(canonicalJson(catalog(...list)));
    expect((await write()).ok).toBe(false);
  });
});

describe("Illustration writes", () => {
  it("target the entry the reader shows, of two with one id", async () => {
    const root = await dataDir();
    const file = "common/illustrations.json";
    const entry = (image: string) =>
      ({ id: "map", file: image, title: image, category: "map" }) as const;
    await fs.mkdir(join(root, "common/images"), { recursive: true });
    await fs.writeFile(join(root, "common/images/b.png"), "x");
    const stored = { entries: [entry("gone.png"), entry("b.png")] };
    await fs.writeFile(join(root, file), canonicalJson(stored));
    const read = await readIllustrations(root, [COMMON_SCOPE]);
    const [found] = read.illustrations;
    const removed = await removeEntry({
      dataDir: root,
      relPath: file,
      id: "map",
      schema: illustrationEntrySchema,
      shows: hasImage(root, COMMON_SCOPE),
      expected: (found && read.etags.get(found)) ?? "none",
    });
    expect(removed).toEqual({ ok: true });
    expect(await text(root, file)).toBe(
      canonicalJson({ entries: [entry("gone.png")] }),
    );
  });

  it("are those the writer compares, image checks and all", async () => {
    const root = await dataDir();
    const entry = { id: "map", file: "a.png", title: "A", category: "map" };
    await fs.mkdir(join(root, "common/images"), { recursive: true });
    await fs.writeFile(join(root, "common/images/a.png"), "x");
    const file = "common/illustrations.json";
    const schema = illustrationEntrySchema;
    await appendEntry(root, file, entry, schema);
    const read = await readIllustrations(root, [COMMON_SCOPE]);
    const [found] = read.illustrations;
    const etag = (found && read.etags.get(found)) ?? "none";
    const removed = await removeEntry({
      dataDir: root,
      relPath: file,
      id: "map",
      schema,
      shows: hasImage(root, COMMON_SCOPE),
      expected: etag,
    });
    expect(removed).toEqual({ ok: true });
  });
});
