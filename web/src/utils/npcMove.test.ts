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
  const key = { world: "eldoria", stem: "guard" };
  const access = npcAccess(key);
  const entry = { ...GUARD, ...key };
  return (draft: NpcDraft = moved, etag = '"v1"') =>
    access.replace(draft, entry, etag, api.fetch);
};
const sent = () => api.writes.map((w) => `${w.method} ${w.url}`);

describe("moving an NPC to another World", () => {
  it("copies the portrait, creates in the target, then deletes the source", async () => {
    const outcome = await saver()();

    expect(sent()).toEqual([
      `POST ${UPLOAD}`,
      `POST ${TARGET}`,
      `DELETE ${SOURCE}`,
    ]);
    expect(api.writes[1]?.body).toMatchObject({ portrait: "pnj/guard.png" });
    expect(api.writes[2]?.ifMatch).toBe('"v1"');
    expect(outcome).toMatchObject({
      ok: true,
      data: { entry: { world: "frostholm", stem: "guard-2" } },
    });
  });

  it("says to remove a portrait whose file is missing", async () => {
    api.fail(IMAGE, "notFound", 404);

    const outcome = await saver()();

    expect(outcome).toMatchObject({
      refusal: {
        error: {
          code: "move.portraitMissing",
          params: { file: "pnj/guard.png" },
        },
      },
    });
    expect(sent()).toEqual([]);
  });

  it("deletes nothing when the creation is refused", async () => {
    api.fail(`POST ${TARGET}`, "invalidBody", 400);

    const outcome = await saver()();

    expect(outcome).toMatchObject({
      refusal: { error: { code: "invalidBody" } },
    });
    expect(sent()).not.toContain(`DELETE ${SOURCE}`);
  });

  it("copies nothing when the source changed since it was opened", async () => {
    api.serve(SOURCE, SAVED, 200, { ETag: '"v2"' });

    const outcome = await saver()();

    expect(outcome).toMatchObject({
      refusal: { error: { code: "preconditionFailed" }, etag: '"v2"' },
    });
    expect(sent()).toEqual([]);
  });

  it("writes over the copy already made when the move is sent again", async () => {
    api.fail(`DELETE ${SOURCE}`, "internal", 500);
    const save = saver();
    expect((await save()).ok).toBe(false);
    api.serve(`DELETE ${SOURCE}`, null, 204);

    const outcome = await save();

    expect(sent().slice(3)).toEqual([`PUT ${COPY}`, `DELETE ${SOURCE}`]);
    expect(api.writes[3]?.ifMatch).toBe('"c1"');
    expect(outcome).toMatchObject({
      ok: true,
      data: { entry: { world: "frostholm", stem: "guard-2" } },
    });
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
