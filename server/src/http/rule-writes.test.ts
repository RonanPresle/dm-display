import { OFFICIAL_RULES, OFFICIAL_SKILLS } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../storage/writer.ts";
import { writeServer } from "./test/write-server.ts";

const { text, entries, canonical, get, send } = writeServer();

const sent = {
  name: { fr: "Œil vif", en: "Keen Eye" },
  description: { fr: "Vise bien.", en: "" },
};
const kept = { name: sent.name, description: "Vise bien." };
const skill = { characteristic: "cunning" };

/** `kept` as stored under `id`, its keys in schema order. */
const storedAs = (extra: object, name: unknown = kept.name) => ({
  id: "oeil-vif",
  name,
  ...extra,
  description: kept.description,
});

const TYPES = [
  {
    key: "state",
    noun: "State",
    url: "/api/states",
    file: "common/rules/states.json",
    official: OFFICIAL_RULES.states[0],
    extra: {},
  },
  {
    key: "quality",
    noun: "Quality",
    url: "/api/qualities",
    file: "common/rules/qualities.json",
    official: OFFICIAL_RULES.qualities[0],
    extra: {},
  },
  {
    key: "skill",
    noun: "Skill",
    url: "/api/skills",
    file: "common/skills.json",
    official: OFFICIAL_SKILLS[0],
    extra: skill,
  },
];

describe.each(TYPES)("$key writes", (type) => {
  const { key, noun, url, file, official, extra } = type;
  const one = `${url}/oeil-vif`;
  const create = () =>
    send(`create${noun}`, "POST", url, { ...sent, ...extra });

  it("creates one, in the file it belongs to", async () => {
    const doc = await canonical(file);
    const made = await create();
    const stored = storedAs(extra);
    expect(made.status).toBe(201);
    expect(made.headers.get("location")).toBe(one);
    expect(made.body).toEqual({ [key]: stored, warnings: [] });
    expect(await text(file)).toBe(
      canonicalJson({ ...doc, entries: [...doc.entries, stored] }),
    );
    const read = await get(one);
    expect(made.headers.get("etag")).toBe(read.headers.get("etag"));
  });

  it("replaces one, and refuses a stale write with 412", async () => {
    const etag = (await create()).headers.get("etag");
    const doc = await canonical(file);
    const next = storedAs(extra, "Eye");
    const saved = await send(`replace${noun}`, "PUT", one, next, etag);
    expect(saved.status).toBe(200);
    const after = canonicalJson({
      ...doc,
      entries: doc.entries.with(-1, next),
    });
    expect(await text(file)).toBe(after);
    const stale = await send(`replace${noun}`, "PUT", one, next, etag);
    expect(stale.status).toBe(412);
    expect(stale.headers.get("etag")).toBe(saved.headers.get("etag"));
    const kill = await send(`delete${noun}`, "DELETE", one, undefined, etag);
    expect(kill.status).toBe(412);
    expect(await text(file)).toBe(after);
  });

  it("deletes one into .trash/", async () => {
    const before = await canonical(file);
    const made = await create();
    const etag = made.headers.get("etag");
    const gone = await send(`delete${noun}`, "DELETE", one, undefined, etag);
    expect(gone.status).toBe(204);
    expect(await text(file)).toBe(canonicalJson(before));
    expect(await entries(`.trash/${file}`)).toEqual([made.body[key]]);
  });

  it("refuses a body without a name with 400", async () => {
    const before = await text(file);
    const body = { ...sent, ...extra, name: { fr: "", en: "" } };
    const refused = await send(`create${noun}`, "POST", url, body);
    expect(refused.status).toBe(400);
    expect(refused.body.issues).toMatchObject([{ path: "/name" }]);
    expect(await text(file)).toBe(before);
  });

  it("refuses to write an Official id with 403", async () => {
    const before = await text(file);
    const id = official?.id ?? "";
    const path = `${url}/${id}`;
    const body = { id, ...kept, ...extra };
    const replaced = await send(`replace${noun}`, "PUT", path, body, '"e"');
    expect(replaced.status).toBe(403);
    expect(replaced.body.error.code).toBe("officialReadOnly");
    const gone = await send(`delete${noun}`, "DELETE", path, undefined, '"e"');
    expect(gone.status).toBe(403);
    expect(await text(file)).toBe(before);
  });
});

it("refuses a Skill without a characteristic", async () => {
  const refused = await send("createSkill", "POST", "/api/skills", sent);
  expect(refused.status).toBe(400);
  expect(refused.body.issues).toMatchObject([{ path: "/characteristic" }]);
});

it("keeps no rating on a quality", async () => {
  const body = { ...sent, rating: 2 };
  const made = await send("createQuality", "POST", "/api/qualities", body);
  expect(made.body.quality).toEqual({ id: "oeil-vif", ...kept });
});
