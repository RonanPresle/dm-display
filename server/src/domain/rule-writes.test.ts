import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { OFFICIAL_RULES, OFFICIAL_SKILLS } from "@dm-display/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getEntry,
  QUALITIES,
  SKILLS,
  STATES,
  type CatalogResource,
} from "./catalog-resource.ts";
import { createEntry, deleteEntry, replaceEntryOf } from "./catalog-writes.ts";
import { openContent } from "./content.ts";

let root = "";
beforeEach(async () => {
  root = await fs.mkdtemp(join(tmpdir(), "dm-rule-writes-"));
});
afterEach(() => fs.rm(root, { recursive: true, force: true }));

/** The writes of one descriptor, against its own Official list. */
function writes<Item extends { id: string }, E extends { id: string }>(
  resource: CatalogResource<Item, E, E>,
  official: readonly { id: string }[],
  entry: Omit<E, "id">,
  file: string,
) {
  const officialId = official[0]?.id ?? "";

  it("refuses to replace or delete an Official entry", async () => {
    const refused = { ok: false, code: "officialReadOnly" };
    const value = { ...entry, id: officialId } as E;
    expect(await replaceEntryOf(resource, root, value, "e", undefined)).toEqual(
      refused,
    );
    expect(
      await deleteEntry(resource, root, officialId, "e", undefined),
    ).toEqual(refused);
  });

  it("suffixes an id that clashes with an Official one", async () => {
    const value = { ...entry, name: officialId };
    const made = await createEntry(resource, root, value);
    expect(made.entity.id).toBe(`${officialId}-2`);
    const stored = JSON.parse(await fs.readFile(join(root, file), "utf8"));
    expect(stored.entries).toEqual([made.entity]);
  });
}

const rule = { name: "Aim", description: "d" };

describe("states", () => {
  writes(STATES, OFFICIAL_RULES.states, rule, "common/rules/states.json");

  it("writes to the file it reads, whatever the case of its name", async () => {
    const dir = join(root, "common", "rules");
    await fs.mkdir(dir, { recursive: true });
    const entries = [{ id: "soaked", name: "Soaked", description: "d" }];
    await fs.writeFile(join(dir, "States.json"), JSON.stringify({ entries }));

    const made = await createEntry(STATES, root, rule);
    const read = await getEntry(STATES, openContent(root), "soaked", null);
    if (!read.ok || !read.etag) throw new Error("soaked is not read");
    const value = { ...read.entity, description: "Wet." };
    const replaced = await replaceEntryOf(STATES, root, value, read.etag, null);

    expect(replaced).toMatchObject({ ok: true, entity: value });
    expect(await fs.readdir(dir)).toEqual(["States.json"]);
    const file = await fs.readFile(join(dir, "States.json"), "utf8");
    expect(JSON.parse(file).entries).toEqual([value, made.entity]);
    expect(
      await deleteEntry(STATES, root, made.entity.id, made.etag, null),
    ).toEqual({ ok: true });
  });
});

describe("qualities", () => {
  const file = "common/rules/qualities.json";
  writes(QUALITIES, OFFICIAL_RULES.qualities, rule, file);
});

describe("skills", () => {
  const skill = { ...rule, characteristic: "intellect" as const };
  writes(SKILLS, OFFICIAL_SKILLS, skill, "common/skills.json");
});
