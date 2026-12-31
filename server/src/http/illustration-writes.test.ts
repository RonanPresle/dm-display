import { describe, expect, it } from "vitest";
import { canonicalJson } from "../storage/writer.ts";
import { writeServer } from "./test/write-server.ts";

const { text, entries, canonical, get, send } = writeServer();

const URL = "/api/illustrations";
const ONE = `${URL}/old-mill`;
const COMMON = "common/illustrations.json";
const WORLD = "worlds/eldoria/illustrations.json";

const sent = {
  file: "maps/overview.png",
  title: { fr: "Old Mill", en: "" },
  category: "place",
  world: null,
};
const stored = {
  id: "old-mill",
  file: "maps/overview.png",
  title: "Old Mill",
  category: "place",
};
const create = (world: string | null = null) =>
  send("createIllustration", "POST", URL, { ...sent, world });
const etagOf = async (world: string | null = null) =>
  (await create(world)).headers.get("etag");

describe("Illustration writes", () => {
  it("creates one in Common's catalog", async () => {
    const doc = await canonical(COMMON);
    const made = await create();
    expect(made.status).toBe(201);
    expect(made.headers.get("location")).toBe(ONE);
    expect(made.body).toEqual({
      illustration: { ...stored, world: null },
      warnings: [],
    });
    expect(await text(COMMON)).toBe(
      canonicalJson({ ...doc, entries: [...doc.entries, stored] }),
    );
    const read = await get(ONE);
    expect(read.headers.get("etag")).toBe(made.headers.get("etag"));
  });

  it("warns about a file that does not exist, and still saves", async () => {
    const body = { ...sent, file: "gone.png" };
    const made = await send("createIllustration", "POST", URL, body);
    expect(made.status).toBe(201);
    expect(made.body.warnings).toMatchObject([
      { path: COMMON, code: "illustrationFileMissing" },
    ]);
    expect((await get(ONE)).status).toBe(200);
  });

  it("replaces one, and refuses a stale write with 412", async () => {
    const etag = await etagOf("eldoria");
    const next = { ...sent, id: "old-mill", title: "Mill", world: "eldoria" };
    const saved = await send("replaceIllustration", "PUT", ONE, next, etag);
    expect(saved.status).toBe(200);
    expect(await entries(WORLD)).toContainEqual({ ...stored, title: "Mill" });
    const stale = await send("replaceIllustration", "PUT", ONE, next, etag);
    expect(stale.status).toBe(412);
    expect(stale.headers.get("etag")).toBe(saved.headers.get("etag"));
  });

  it("moves one to another scope, out of its first catalog", async () => {
    const from = await canonical(COMMON);
    const to = await canonical(WORLD);
    const etag = await etagOf();
    const next = { ...sent, id: "old-mill", world: "eldoria" };
    const moved = await send("replaceIllustration", "PUT", ONE, next, etag);
    expect(moved.status).toBe(200);
    expect(moved.body.illustration).toEqual({ ...stored, world: "eldoria" });
    expect(await text(COMMON)).toBe(canonicalJson(from));
    expect(await text(WORLD)).toBe(
      canonicalJson({ ...to, entries: [...to.entries, stored] }),
    );
  });

  it("refuses a move onto a catalog that has the id with 409", async () => {
    // Both catalogs of the fixtures have a `market-square`.
    const read = await get(`${URL}/market-square`);
    const { illustration } = await read.json();
    const before = await text(COMMON);
    const moved = await send(
      "replaceIllustration",
      "PUT",
      `${URL}/market-square`,
      { ...illustration, world: "eldoria" },
      read.headers.get("etag"),
    );
    expect(moved.status).toBe(409);
    expect(moved.body.error.code).toBe("idTaken");
    expect(await text(COMMON)).toBe(before);
  });

  it("deletes the catalog entry into .trash/, keeping the image", async () => {
    const before = await canonical(WORLD);
    const etag = await etagOf("eldoria");
    const gone = await send(
      "deleteIllustration",
      "DELETE",
      ONE,
      undefined,
      etag,
    );
    expect(gone.status).toBe(204);
    expect(await text(WORLD)).toBe(canonicalJson(before));
    expect(await entries(`.trash/${WORLD}`)).toEqual([stored]);
    await expect(
      text("common/images/maps/overview.png"),
    ).resolves.toBeDefined();
  });

  it.each([
    ["file", { file: undefined }],
    ["category", { category: "song" }],
    ["world", { world: undefined }],
  ])("refuses a bad %s with 400", async (field, change) => {
    const before = await text(COMMON);
    const body = { ...sent, ...change };
    const refused = await send("createIllustration", "POST", URL, body);
    expect(refused.status).toBe(400);
    expect(refused.body.issues).toMatchObject([{ path: `/${field}` }]);
    expect(await text(COMMON)).toBe(before);
  });

  it("refuses an unknown World with 404", async () => {
    expect((await create("nowhere")).status).toBe(404);
  });

  describe("with one id in two scopes", () => {
    // Both catalogs of the fixtures have a `market-square`.
    const TWIN = `${URL}/market-square`;
    const inWorld = `${TWIN}?currentWorld=eldoria`;
    const read = async (path: string) => {
      const got = await get(path);
      const { illustration } = await got.json();
      return { illustration, etag: got.headers.get("etag") };
    };

    it("reads, replaces and deletes the one of the named scope", async () => {
      const common = await text(COMMON);
      const world = await read(inWorld);
      expect(world.illustration.world).toBe("eldoria");
      expect((await read(`${TWIN}?currentWorld=`)).illustration.world).toBe(
        null,
      );
      const next = { ...world.illustration, title: "Renamed" };
      const saved = await send(
        "replaceIllustration",
        "PUT",
        inWorld,
        next,
        world.etag,
      );
      expect(saved.status).toBe(200);
      expect(await entries(WORLD)).toContainEqual(
        expect.objectContaining({ title: "Renamed" }),
      );
      const gone = await send(
        "deleteIllustration",
        "DELETE",
        inWorld,
        undefined,
        saved.headers.get("etag"),
      );
      expect(gone.status).toBe(204);
      expect(await entries(`.trash/${WORLD}`)).toHaveLength(1);
      expect(await text(COMMON)).toBe(common);
    });

    it("names Common's when no scope is given", async () => {
      expect((await read(TWIN)).illustration.world).toBe(null);
    });

    it("answers 404 for a scope that does not have it", async () => {
      expect((await get(`${TWIN}?currentWorld=nowhere`)).status).toBe(404);
    });
  });
});
