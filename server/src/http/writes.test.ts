import { describe, expect, it } from "vitest";
import { canonicalJson } from "../storage/writer.ts";
import { writeServer } from "./test/write-server.ts";

const FILE = "common/talents.json";
const { text, entries, canonical, get, send } = writeServer();

const talent = {
  tier: 2,
  activation: "passive",
  ranked: false,
  name: { fr: "Œil vif", en: "Keen Eye" },
  description: { fr: "Vise bien.", en: "" },
};

const create = (body: unknown = talent) =>
  send("createTalent", "POST", "/api/talents", body);

describe("talent writes", () => {
  it("creates one: 201, Location, ETag, Free text packed", async () => {
    const doc = await canonical(FILE);
    const made = await create();
    const stored = {
      id: "oeil-vif",
      ...talent,
      description: "Vise bien.",
    };
    expect(made.status).toBe(201);
    expect(made.headers.get("location")).toBe("/api/talents/oeil-vif");
    expect(made.body).toEqual({ talent: stored, warnings: [] });
    expect(await text(FILE)).toBe(
      canonicalJson({ ...doc, entries: [...doc.entries, stored] }),
    );
    const read = await get("/api/talents/oeil-vif");
    expect(made.headers.get("etag")).toBe(read.headers.get("etag"));
  });

  it("replaces one, leaving the other entries as they were", async () => {
    const etag = (await create()).headers.get("etag");
    const doc = await canonical(FILE);
    const next = { id: "oeil-vif", ...talent, tier: 3, name: { en: "Eye" } };
    const url = "/api/talents/oeil-vif";
    const saved = await send("replaceTalent", "PUT", url, next, etag);
    expect(saved.status).toBe(200);
    const stored = { ...next, description: "Vise bien." };
    expect(saved.headers.get("etag")).not.toBe(etag);
    expect(await text(FILE)).toBe(
      canonicalJson({ ...doc, entries: doc.entries.with(-1, stored) }),
    );
    const stale = await send("replaceTalent", "PUT", url, next, etag);
    expect(stale.status).toBe(412);
    expect(stale.body.error.code).toBe("preconditionFailed");
    expect(stale.headers.get("etag")).toBe(saved.headers.get("etag"));
  });

  it("deletes one into .trash/", async () => {
    const before = await canonical(FILE);
    const made = await create();
    const etag = made.headers.get("etag");
    const url = "/api/talents/oeil-vif";
    const gone = await send("deleteTalent", "DELETE", url, undefined, etag);
    expect(gone.status).toBe(204);
    expect(await text(FILE)).toBe(canonicalJson(before));
    expect(await entries(`.trash/${FILE}`)).toEqual([made.body.talent]);
  });

  it("saves an unresolved Reference with a warning", async () => {
    const made = await create({ ...talent, description: "[[states:nope]]" });
    expect(made.status).toBe(201);
    expect(made.body.warnings).toEqual([
      { path: FILE, code: "unknownRule", params: { ref: "states:nope" } },
    ]);
  });

  it.each([
    [
      "blank required Free text",
      { ...talent, name: { fr: " ", en: "" } },
      [{ path: "/name", code: "invalidField", params: { field: "name" } }],
    ],
    [
      "a tier out of range",
      { ...talent, tier: 6 },
      [{ path: "/tier", code: "tooBig", params: { field: "tier" } }],
    ],
    [
      "a body that is not an object",
      "[]",
      [{ path: "", code: "fileNotObject", params: {} }],
    ],
    [
      "text that is not JSON",
      "{",
      [{ path: "", code: "invalidJson", params: { line: 1, column: 2 } }],
    ],
  ])("refuses %s with 400 invalidBody", async (_, body, issues) => {
    const before = await text(FILE);
    const refused = await create(body);
    expect(refused.status).toBe(400);
    expect(refused.body).toEqual({
      error: { code: "invalidBody", params: {} },
      issues,
    });
    expect(await text(FILE)).toBe(before);
  });

  it("refuses to change an id", async () => {
    const etag = (await create()).headers.get("etag");
    const body = { ...talent, id: "other" };
    const url = "/api/talents/oeil-vif";
    const refused = await send("replaceTalent", "PUT", url, body, etag);
    expect(refused.body.issues).toEqual([
      { path: "/id", code: "invalidValue", params: { field: "id" } },
    ]);
  });
});
