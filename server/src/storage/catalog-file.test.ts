import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { musicEntrySchema } from "@dm-display/shared";
import { readCatalogFile } from "./catalog-file.ts";

const dirs: string[] = [];
afterEach(async () => {
  const o = { recursive: true, force: true };
  for (const d of dirs.splice(0)) await fs.rm(d, o);
});

const FILE = "worlds/alpha/music.json";
const ID = "dQw4w9WgXcQ";
const track = (title: string) => ({ title, url: `https://youtu.be/${ID}` });

/** A DATA_DIR whose catalog file holds `content` (raw text if a string). */
async function dataDir(content?: unknown) {
  const root = await fs.mkdtemp(join(tmpdir(), "dm-catalog-"));
  dirs.push(root);
  await fs.mkdir(join(root, dirname(FILE)), { recursive: true });
  if (content !== undefined) {
    const text =
      typeof content === "string" ? content : JSON.stringify(content);
    await fs.writeFile(join(root, FILE), text);
  }
  return root;
}
const read = (root: string) => readCatalogFile(root, FILE, musicEntrySchema);
const readContent = async (content?: unknown) => read(await dataDir(content));
const only = (code: string, params: object = {}) => ({
  entries: [],
  warnings: [{ path: FILE, code, params }],
});

describe("readCatalogFile", () => {
  it("gives each valid entry, parsed, with its index in the file", async () => {
    const bad = { title: "Bad", url: "nope" };
    const file = {
      $schema: "../s.json",
      entries: [track("A"), bad, track("C")],
    };
    expect(await readContent(file)).toEqual({
      entries: [
        {
          value: { title: "A", videoId: ID },
          index: 0,
          etag: expect.any(String),
        },
        {
          value: { title: "C", videoId: ID },
          index: 2,
          etag: expect.any(String),
        },
      ],
      warnings: [
        {
          path: FILE,
          code: "invalidYoutubeUrl",
          params: { field: "entries.1.url" },
        },
      ],
    });
  });

  it("gives nothing, and no warning, when the file is missing", async () => {
    expect(await readContent()).toEqual({ entries: [], warnings: [] });
  });

  it("warns on a folder or a symlink in place of the file", async () => {
    const root = await dataDir();
    await fs.mkdir(join(root, FILE));
    expect(await read(root)).toEqual(only("notAFile"));

    const link = await dataDir();
    const target = join(await dataDir({ entries: [track("A")] }), FILE);
    await fs.symlink(target, join(link, FILE));
    expect(await read(link)).toEqual(only("notAFile"));
  });

  it("warns on invalid JSON at its line and column", async () => {
    expect(await readContent("{\n  bad")).toEqual(
      only("invalidJson", { line: 2, column: 3 }),
    );
  });

  it("warns when the file cannot be read", async () => {
    const root = await dataDir({ entries: [track("A")] });
    await fs.chmod(join(root, FILE), 0o000);
    try {
      expect(await read(root)).toEqual(only("readDenied"));
    } finally {
      await fs.chmod(join(root, FILE), 0o600);
    }
  });

  it("warns with catalogFileIsArray on a top-level array", async () => {
    expect(await readContent([track("A")])).toEqual(only("catalogFileIsArray"));
  });

  it("warns when the object has no entries list", async () => {
    expect(await readContent({ title: "A" })).toEqual(
      only("invalidType", { field: "entries" }),
    );
  });

  it("warns when the file is not an object", async () => {
    expect(await readContent("42")).toEqual(only("fileNotObject"));
  });
});
