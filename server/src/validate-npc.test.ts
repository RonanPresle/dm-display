import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { validateNpcFile } from "./validate-npc.ts";

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "dm-display-validate-npc-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

const validNpc = (overrides: Record<string, unknown> = {}) => ({
  name: "City Guard",
  type: "rival",
  characteristics: {
    brawn: 3,
    agility: 2,
    intellect: 2,
    cunning: 2,
    willpower: 2,
    presence: 2,
  },
  soak: 4,
  woundThreshold: 12,
  defense: { melee: 1, ranged: 0 },
  ...overrides,
});

async function writeNpc(
  root: string,
  filename: string,
  content: unknown,
): Promise<string> {
  const npcsDir = join(root, "eldoria", "npcs");
  await mkdir(npcsDir, { recursive: true });
  const filePath = join(npcsDir, filename);
  await writeFile(
    filePath,
    typeof content === "string" ? content : JSON.stringify(content),
  );
  return filePath;
}

describe("validateNpcFile", () => {
  it("succeeds for a valid NPC JSON file without a portrait", async () => {
    const filePath = await writeNpc(
      await makeTempDir(),
      "guard.json",
      validNpc(),
    );
    const res = await validateNpcFile(filePath);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.npc.name).toBe("City Guard");
      expect(res.filePath).toBe(filePath);
    }
  });

  it("returns an error when the file is missing or not a regular file", async () => {
    const dir = await makeTempDir();
    expect(await validateNpcFile(join(dir, "missing.json"))).toEqual({
      ok: false,
      errors: [expect.stringMatching(/not found/i)],
    });
    expect(await validateNpcFile(dir)).toEqual({
      ok: false,
      errors: [expect.stringMatching(/not a file/i)],
    });
  });

  it("returns an Invalid JSON error for malformed JSON", async () => {
    const filePath = await writeNpc(
      await makeTempDir(),
      "broken.json",
      "{ invalid json",
    );
    expect(await validateNpcFile(filePath)).toEqual({
      ok: false,
      errors: [expect.stringMatching(/^Invalid JSON: /)],
    });
  });

  it("returns field-level errors on Zod schema violations", async () => {
    const filePath = await writeNpc(
      await makeTempDir(),
      "bad.json",
      validNpc({
        characteristics: { ...validNpc().characteristics, brawn: 9 },
        woundThreshold: 0,
        portrait: "../secret.png",
      }),
    );
    expect(await validateNpcFile(filePath)).toEqual({
      ok: false,
      errors: expect.arrayContaining([
        expect.stringMatching(/^characteristics\.brawn: /),
        expect.stringMatching(/^woundThreshold: /),
        expect.stringMatching(/^portrait: /),
      ]),
    });
  });

  it("verifies portrait exists in sibling assets directory", async () => {
    const root = await makeTempDir();
    const npcPath = await writeNpc(
      root,
      "guard.json",
      validNpc({ portrait: "guard.png" }),
    );
    expect(await validateNpcFile(npcPath)).toEqual({
      ok: false,
      errors: [expect.stringMatching(/^portrait: .*not found/i)],
    });
    await mkdir(join(root, "eldoria", "assets"), { recursive: true });
    await writeFile(join(root, "eldoria", "assets", "guard.png"), "png");
    expect((await validateNpcFile(npcPath)).ok).toBe(true);
  });

  it("rejects portraits with unsupported image extensions", async () => {
    const root = await makeTempDir();
    await mkdir(join(root, "eldoria", "assets"), { recursive: true });
    await writeFile(join(root, "eldoria", "assets", "guard.svg"), "<svg/>");
    const npcPath = await writeNpc(
      root,
      "guard.json",
      validNpc({ portrait: "guard.svg" }),
    );
    expect(await validateNpcFile(npcPath)).toEqual({
      ok: false,
      errors: [expect.stringMatching(/^portrait: .*unsupported/i)],
    });
  });
});
