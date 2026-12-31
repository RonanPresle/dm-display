import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { OFFICIAL_RULES, OFFICIAL_SKILLS } from "@dm-display/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  QUALITIES,
  SKILLS,
  STATES,
  type CatalogResource,
} from "./catalog-resource.ts";
import { createEntry, deleteEntry, replaceEntryOf } from "./catalog-writes.ts";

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
});

describe("qualities", () => {
  const file = "common/rules/qualities.json";
  writes(QUALITIES, OFFICIAL_RULES.qualities, rule, file);
});

describe("skills", () => {
  const skill = { ...rule, characteristic: "intellect" as const };
  writes(SKILLS, OFFICIAL_SKILLS, skill, "common/skills.json");
});
