import { describe, expect, it } from "vitest";
import { canonicalJson } from "../storage/writer.ts";
import { writeServer } from "./test/write-server.ts";

const { text, get, send } = writeServer();

const collection = "/api/worlds/eldoria/npcs";
const one = `${collection}/garde`;
const file = "worlds/eldoria/npcs/garde.json";

const weapon = {
  name: { fr: "Lance", en: "" },
  skill: "melee-light",
  damage: 6,
  range: "engaged",
  qualities: [],
};
const sent = {
  extra: "dropped",
  type: "rival",
  name: { fr: "Garde", en: " " },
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
  abilities: [{ name: { fr: "", en: "Wall" }, description: "Tient." }],
  weapons: [weapon],
  equipment: [{ fr: "Cor", en: "Horn" }],
  notes: { fr: "", en: "" },
};
/** `sent` as stored: schema field order, Free text packed. */
const stored = {
  name: "Garde",
  type: "rival",
  characteristics: sent.characteristics,
  soak: 3,
  woundThreshold: 10,
  defense: sent.defense,
  skills: [],
  talents: [],
  abilities: [{ name: { en: "Wall" }, description: "Tient." }],
  weapons: [{ ...weapon, name: "Lance" }],
  equipment: sent.equipment,
};

const create = () => send("createNpc", "POST", collection, sent);

describe("NPC writes", () => {
  it("creates one in a canonical file named from its name", async () => {
    const made = await create();
    expect(made.status).toBe(201);
    expect(made.headers.get("location")).toBe(one);
    expect(made.body).toEqual({ npc: stored, warnings: [] });
    expect(await text(file)).toBe(canonicalJson(stored));
    const read = await get(one);
    expect(made.headers.get("etag")).toBe(read.headers.get("etag"));
  });

  it("replaces one, keeping its $schema", async () => {
    const url = `${collection}/city-guard`;
    const path = "worlds/eldoria/npcs/city-guard.json";
    const { $schema } = JSON.parse(await text(path));
    const etag = (await get(url)).headers.get("etag");
    const saved = await send("replaceNpc", "PUT", url, sent, etag);
    expect(saved.status).toBe(200);
    expect(await text(path)).toBe(canonicalJson({ $schema, ...stored }));
    const read = await get(url);
    expect(saved.headers.get("etag")).toBe(read.headers.get("etag"));
  });

  it("deletes one into .trash/", async () => {
    const etag = (await create()).headers.get("etag");
    const gone = await send("deleteNpc", "DELETE", one, undefined, etag);
    expect(gone.status).toBe(204);
    expect(await text(`.trash/${file}`)).toBe(canonicalJson(stored));
    await expect(text(file)).rejects.toThrow("ENOENT");
    expect((await get(one)).status).toBe(404);
  });

  it("points into a weapon of a refused body", async () => {
    const made = await create();
    const bad = { ...sent, weapons: [{ ...weapon, damage: -1, name: "" }] };
    const etag = made.headers.get("etag");
    for (const refused of [
      await send("createNpc", "POST", collection, bad),
      await send("replaceNpc", "PUT", one, bad, etag),
    ]) {
      expect(refused.status).toBe(400);
      expect(refused.body.error.code).toBe("invalidBody");
      const paths = refused.body.issues.map((i: { path: string }) => i.path);
      expect(paths).toEqual(["/weapons/0/name", "/weapons/0/damage"]);
    }
    expect(await text(file)).toBe(canonicalJson(stored));
  });

  it("answers 404 for an unknown World or NPC", async () => {
    const url = "/api/worlds/nowhere/npcs";
    expect((await send("createNpc", "POST", url, sent)).status).toBe(404);
    const none = `${collection}/none`;
    const put = await send("replaceNpc", "PUT", none, sent, '"x"');
    const del = await send("deleteNpc", "DELETE", none, undefined, '"x"');
    expect([put.status, del.status]).toEqual([404, 404]);
    await expect(text("worlds/nowhere")).rejects.toThrow("ENOENT");
  });

  it("requires a current If-Match", async () => {
    const first = (await create()).headers.get("etag");
    const next = { ...sent, soak: 4 };
    const saved = await send("replaceNpc", "PUT", one, next, first);
    const before = await text(file);
    for (const [id, method, body] of [
      ["replaceNpc", "PUT", sent],
      ["deleteNpc", "DELETE", undefined],
    ] as const) {
      expect((await send(id, method, one, body)).status).toBe(428);
      const stale = await send(id, method, one, body, first);
      expect(stale.status).toBe(412);
      expect(stale.headers.get("etag")).toBe(saved.headers.get("etag"));
    }
    expect(await text(file)).toBe(before);
  });
});
