import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { OFFICIAL_TALENTS } from "@dm-display/shared";
import { afterEach, expect, it } from "vitest";
import { openContent } from "./content.ts";

let root = "";
afterEach(() => fs.rm(root, { recursive: true, force: true }));

// What `.trash/` mirrors must never come back as data (ADR 0002 amendment).
it("skips the hidden .trash/ folder at the DATA_DIR root", async () => {
  root = await fs.mkdtemp(join(tmpdir(), "dm-trash-"));
  const talent = {
    id: "gone",
    tier: 1,
    activation: "passive",
    ranked: false,
    name: "Gone",
    description: "d",
  };
  const files = {
    ".trash/common/talents.json": { entries: [talent] },
    ".trash/worlds/ghost/npcs/orc.json": {},
    ".trash/worlds/ghost/music.json": { entries: [{}] },
  };
  for (const [path, content] of Object.entries(files)) {
    await fs.mkdir(join(root, dirname(path)), { recursive: true });
    await fs.writeFile(join(root, path), JSON.stringify(content));
  }
  const content = openContent(root);
  const parts = await Promise.all([
    content.worlds(),
    content.npcs(),
    content.music(),
  ]);
  for (const part of parts)
    expect(part).toMatchObject({ items: [], warnings: [] });
  const talents = await content.talents();
  expect(talents.items).toHaveLength(OFFICIAL_TALENTS.length);
});
