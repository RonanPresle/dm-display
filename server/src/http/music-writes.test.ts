import { createHash } from "node:crypto";
import { rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { repoFile } from "./test/contract.ts";
import { writeServer } from "./test/write-server.ts";

const { text, send, request, root } = writeServer();
const write = (path: string, doc: object) =>
  writeFile(join(root(), path), JSON.stringify(doc));

const common = "/api/common/music";
const eldoria = "/api/worlds/eldoria/music";
const file = "worlds/eldoria/music.json";

const read = () => send("getWorldMusic", "GET", eldoria);
const currentEtag = async () => (await read()).headers.get("etag");
const hashOf = (content: string) =>
  `"${createHash("sha256").update(content).digest("hex")}"`;
const remove = () => rm(join(root(), file));
const put = (entries: unknown, etag?: string | null, also = {}) =>
  send("replaceWorldMusic", "PUT", eldoria, { entries }, etag, also);
const none = { "If-None-Match": "*" };

const intro = { title: "Intro", url: "https://youtu.be/aaaaaaaaaaa" };
const boss = { title: "Boss", url: "bbbbbbbbbbb" };

describe("track list reads", () => {
  it("gives a scope's list as written, under the hash of the file", async () => {
    const got = await send("getCommonMusic", "GET", common);
    expect(got.body).toEqual({
      music: {
        entries: [
          {
            title: "Tavern Ambience",
            url: "https://www.youtube.com/watch?v=VIDEO_ID_01",
          },
        ],
      },
      warnings: [],
    });
    expect(got.headers.get("etag")).toBe(
      hashOf(await text("common/music.json")),
    );
  });

  it("leaves out a bad track and warns about it", async () => {
    await put([intro], await currentEtag());
    const bad = { title: "Bad", url: "https://example.com/x" };
    await write(file, { entries: [intro, bad] });
    const got = await read();
    expect(got.body.music.entries).toEqual([intro]);
    expect(got.body.warnings).toMatchObject([
      { path: file, code: "invalidYoutubeUrl" },
    ]);
  });

  it.each([
    ["a scope without `music.json`", eldoria],
    ["an unknown World", "/api/worlds/nowhere/music"],
  ])("answers 404 to %s", async (_, path) => {
    await remove();
    expect((await send("getWorldMusic", "GET", path)).status).toBe(404);
  });
});

describe("track list writes", () => {
  it("replaces the list canonically, keeping `$schema`", async () => {
    const saved = await put([intro, boss], await currentEtag());
    expect(saved.status).toBe(200);
    expect(saved.body).toEqual({
      music: { entries: [intro, boss] },
      warnings: [],
    });
    const { $schema } = JSON.parse(await text(file));
    expect($schema).toBeDefined();
    expect(await text(file)).toBe(
      `${JSON.stringify({ $schema, entries: [intro, boss] }, null, 2)}\n`,
    );
    expect(saved.headers.get("etag")).toBe(await currentEtag());
  });

  it("keeps every untouched entry as the file holds it", async () => {
    const noted = { ...intro, note: "for the tavern" };
    const spaced = { url: " bbbbbbbbbbb ", title: " Boss ", volume: 3 };
    await write(file, { entries: [noted, spaced] });
    const stored = async () => JSON.parse(await text(file)).entries;
    const added = { title: "Storm", url: "ccccccccccc" };

    // A client sends what a GET gave it: known keys, trimmed.
    await put([intro, boss, added], await currentEtag());
    expect(await stored()).toEqual([noted, spaced, added]);
    await put([boss, added], await currentEtag());
    expect(await stored()).toEqual([spaced, added]);
  });

  it("drops the unknown keys of the edited entry only", async () => {
    const noted = { ...intro, note: "mine" };
    await write(file, { entries: [noted, { ...boss, note: "theirs" }] });
    const renamed = { ...intro, title: "Opening" };
    await put([renamed, boss], await currentEtag());
    expect(JSON.parse(await text(file)).entries).toEqual([
      renamed,
      { ...boss, note: "theirs" },
    ]);
  });

  it("refuses to replace a list that holds invalid tracks, which it would erase", async () => {
    const bad = { title: "Bad", url: "https://example.com/x" };
    await write(file, { entries: [intro, bad] });
    const before = await text(file);
    const refused = await put([intro], await currentEtag());
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe("invalidEntries");
    expect(await text(file)).toBe(before);
  });

  it("keeps a new order", async () => {
    await put([intro, boss], await currentEtag());
    await put([boss, intro], await currentEtag());
    expect(JSON.parse(await text(file)).entries).toEqual([boss, intro]);
  });

  it("writes the Common list", async () => {
    const etag = (await send("getCommonMusic", "GET", common)).headers.get(
      "etag",
    );
    const saved = await send(
      "replaceCommonMusic",
      "PUT",
      common,
      { entries: [] },
      etag,
    );
    expect(saved.status).toBe(200);
    expect(JSON.parse(await text("common/music.json")).entries).toEqual([]);
  });

  it("creates a missing file with `If-None-Match: *`", async () => {
    await remove();
    const made = await put([intro], null, none);
    expect(made.status).toBe(201);
    expect(JSON.parse(await text(file))).toEqual({ entries: [intro] });
  });

  it.each([
    "https://example.com/watch?v=aaaaaaaaaaa",
    "https://www.youtube.com/playlist?list=PL123",
  ])("refuses the link %s and writes nothing", async (url) => {
    const before = await text(file);
    const refused = await put(
      [intro, { title: "X", url }],
      await currentEtag(),
    );
    expect(refused.status).toBe(400);
    expect(refused.body.issues).toMatchObject([
      { path: "/entries/1/url", code: "invalidYoutubeUrl" },
    ]);
    expect(await text(file)).toBe(before);
  });

  it("refuses a stale replace with the current ETag", async () => {
    const stale = await currentEtag();
    const saved = await put([intro], stale);
    const refused = await put([boss], stale);
    expect(refused.status).toBe(412);
    expect(refused.headers.get("etag")).toBe(saved.headers.get("etag"));
    expect(JSON.parse(await text(file)).entries).toEqual([intro]);
  });

  it("does not create over one that exists", async () => {
    const before = await text(file);
    expect((await put([intro], null, none)).status).toBe(412);
    expect(await text(file)).toBe(before);
  });

  it("answers 428 without a precondition", async () => {
    const before = await text(file);
    expect((await put([intro])).status).toBe(428);
    expect(await text(file)).toBe(before);
  });

  it("answers 404 to an unknown World", async () => {
    const path = "/api/worlds/nowhere/music";
    const body = { entries: [] };
    const refused = await send(
      "replaceWorldMusic",
      "PUT",
      path,
      body,
      null,
      none,
    );
    expect(refused.status).toBe(404);
  });

  it("answers 415 to a body that is not JSON", async () => {
    const res = await request(eldoria, { method: "PUT", body: "x" });
    expect(res.status).toBe(415);
  });

  it("never writes through a list that leaves DATA_DIR", async () => {
    await remove();
    await symlink(repoFile("README.md"), join(root(), file));
    expect((await put([intro], null, none)).status).toBe(403);
  });
});
