import { npcSchema } from "@dm-display/shared";
import { beforeEach, describe, expect, it } from "vitest";
import { fakeApi } from "../test/fakeApi";
import { npcAccess, npcDraft, type NpcDraft } from "./npcDraft";

const SOURCE = "/api/worlds/eldoria/npcs/guard";
const TARGET = "/api/worlds/frostholm/npcs";
const COPY = `${TARGET}/guard-2`;
const IMAGE = "/api/worlds/eldoria/images/pnj/guard.png";
const UPLOAD = "/api/worlds/frostholm/images/pnj?name=guard.png";
const GUARD = npcSchema.parse({
  name: "Garde",
  type: "rival",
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
  portrait: "pnj/guard.png",
});
const SAVED = { npc: GUARD, warnings: [] };

let api: ReturnType<typeof fakeApi>;

beforeEach(() => {
  api = fakeApi();
  api.serve(SOURCE, SAVED, 200, { ETag: '"v1"' });
  api.serve(IMAGE, "png");
  api.serve(`POST ${UPLOAD}`, { path: "pnj/guard.png" }, 201);
  api.serve(`POST ${TARGET}`, SAVED, 201, { Location: COPY, ETag: '"c1"' });
  api.serve(`PUT ${COPY}`, SAVED, 200, { ETag: '"c2"' });
  api.serve(`DELETE ${SOURCE}`, null, 204);
});

const moved: NpcDraft = { ...npcDraft(GUARD), world: "frostholm" };

/** Saves `draft` over the source, as the editor does. */
const saver = () => {
  const access = npcAccess({ world: "eldoria", stem: "guard" });
  return (draft: NpcDraft = moved, etag = '"v1"') =>
    access.replace(draft, GUARD, etag, api.fetch);
};
const sent = () => api.writes.map((w) => `${w.method} ${w.url}`);

describe("moving an NPC to another World", () => {
  it("copies the portrait, creates in the target, then deletes the source", async () => {
    const reply = await saver()();

    expect(sent()).toEqual([
      `POST ${UPLOAD}`,
      `POST ${TARGET}`,
      `DELETE ${SOURCE}`,
    ]);
    expect(api.writes[1]?.body).toMatchObject({ portrait: "pnj/guard.png" });
    expect(api.writes[2]?.ifMatch).toBe('"v1"');
    expect(reply.response.headers.get("Location")).toBe(COPY);
  });

  it("deletes nothing when the portrait cannot be read", async () => {
    api.fail(IMAGE, "notFound", 404);

    const reply = await saver()();

    expect(reply.response.status).toBe(404);
    expect(sent()).toEqual([]);
  });

  it("says to remove a portrait whose file is missing", async () => {
    api.fail(IMAGE, "notFound", 404);

    const reply = await saver()();

    expect(reply.error).toEqual({
      error: {
        code: "move.portraitMissing",
        params: { file: "pnj/guard.png" },
      },
    });
  });

  it("deletes nothing when the creation is refused", async () => {
    api.fail(`POST ${TARGET}`, "invalidBody", 400);

    const reply = await saver()();

    expect(reply.response.status).toBe(400);
    expect(sent()).not.toContain(`DELETE ${SOURCE}`);
  });

  it("copies nothing when the source changed since it was opened", async () => {
    api.serve(SOURCE, SAVED, 200, { ETag: '"v2"' });

    const reply = await saver()();

    expect(reply.response.status).toBe(412);
    expect(reply.response.headers.get("ETag")).toBe('"v2"');
    expect(sent()).toEqual([]);
  });

  it("writes over the copy already made when the move is sent again", async () => {
    api.fail(`DELETE ${SOURCE}`, "internal", 500);
    const save = saver();
    expect((await save()).response.status).toBe(500);
    api.serve(`DELETE ${SOURCE}`, null, 204);

    const reply = await save();

    expect(sent().slice(3)).toEqual([`PUT ${COPY}`, `DELETE ${SOURCE}`]);
    expect(api.writes[3]?.ifMatch).toBe('"c1"');
    expect(reply.response.headers.get("Location")).toBe(COPY);
  });

  it("creates again when the copy is gone meanwhile", async () => {
    api.fail(`DELETE ${SOURCE}`, "internal", 500);
    const save = saver();
    await save();
    api.fail(`PUT ${COPY}`, "notFound", 404);
    api.serve(`DELETE ${SOURCE}`, null, 204);

    await save();

    expect(sent().slice(3)).toEqual([
      `PUT ${COPY}`,
      `POST ${TARGET}`,
      `DELETE ${SOURCE}`,
    ]);
  });
});
