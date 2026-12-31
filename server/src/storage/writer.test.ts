import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { canonicalJson, readTextFile, writeTextFile } from "./writer.ts";

const dirs: string[] = [];
afterEach(async () => {
  const o = { recursive: true, force: true };
  for (const d of dirs.splice(0)) await fs.rm(d, o);
});

const FILE = "worlds/alpha/scenario.md";

async function dataDir(content?: string) {
  const root = await fs.mkdtemp(join(tmpdir(), "dm-writer-"));
  dirs.push(root);
  await fs.mkdir(join(root, dirname(FILE)), { recursive: true });
  if (content !== undefined) await fs.writeFile(join(root, FILE), content);
  return root;
}
const text = (root: string) => fs.readFile(join(root, FILE), "utf8");
const listed = (root: string) => fs.readdir(join(root, dirname(FILE)));
const etagOf = async (root: string) =>
  (await readTextFile(root, FILE))?.etag ?? "none";

describe("canonicalJson", () => {
  it("writes 2-space JSON with one trailing newline and LF", () => {
    expect(canonicalJson({ a: ["é\r\n"] })).toBe(
      '{\n  "a": [\n    "é\\r\\n"\n  ]\n}\n',
    );
  });
});

describe("writeTextFile", () => {
  it("writes LF lines and one trailing newline", async () => {
    const root = await dataDir();
    await writeTextFile(root, FILE, "# A\r\nb\r\n\r\n", null);
    expect(await text(root)).toBe("# A\nb\n");
  });

  it("gives an ETag stable across reads and changed by a write", async () => {
    const root = await dataDir("one\n");
    const before = await etagOf(root);
    expect(await etagOf(root)).toBe(before);
    const written = await writeTextFile(root, FILE, "two", before);
    expect(written).toEqual({
      ok: true,
      text: "two\n",
      etag: await etagOf(root),
    });
    expect(await etagOf(root)).not.toBe(before);
  });

  it("refuses a stale ETag with the current one, leaving the file", async () => {
    const root = await dataDir("one\n");
    const etag = await etagOf(root);
    for (const stale of ["old", null]) {
      expect(await writeTextFile(root, FILE, "two", stale)).toEqual({
        ok: false,
        code: "preconditionFailed",
        etag,
      });
    }
    expect(await text(root)).toBe("one\n");
  });

  it("refuses an ETag for a file that is gone", async () => {
    const root = await dataDir();
    expect(await writeTextFile(root, FILE, "two", "old")).toEqual({
      ok: false,
      code: "preconditionFailed",
      etag: null,
    });
  });

  it("lets one of two concurrent writes with the same ETag win", async () => {
    const root = await dataDir("one\n");
    const etag = await etagOf(root);
    const results = await Promise.all([
      writeTextFile(root, FILE, "two", etag),
      writeTextFile(root, FILE, "three", etag),
    ]);
    expect(results.map((r) => r.ok)).toEqual([true, false]);
    expect(await text(root)).toBe("two\n");
  });

  it("leaves the old file and no temp file when the rename fails", async () => {
    const root = await dataDir("one\n");
    const failing = {
      rename: () => Promise.reject(new Error("power cut")),
    };
    await expect(
      writeTextFile(root, FILE, "two", await etagOf(root), failing),
    ).rejects.toThrow("power cut");
    expect(await listed(root)).toEqual(["scenario.md"]);
    expect(await text(root)).toBe("one\n");
  });

  it("refuses a path that leaves DATA_DIR or names a hidden file", async () => {
    const root = await dataDir();
    for (const path of ["worlds/../x.md", "worlds/.hidden/x.md", "/x.md"]) {
      await expect(writeTextFile(root, path, "x", null)).rejects.toThrow(
        "Unsafe path",
      );
    }
  });
});
