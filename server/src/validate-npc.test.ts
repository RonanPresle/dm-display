import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { validateNpcFile } from "./validate-npc.ts";

let root = "";
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "dm-validate-npc-"));
});
afterEach(() => rm(root, { recursive: true, force: true }));

const ch = Object.fromEntries(
  "brawn,agility,intellect,cunning,willpower,presence"
    .split(",")
    .map((k) => [k, 2]),
);
const npc = (overrides: Record<string, unknown> = {}) => ({
  name: "City Guard",
  type: "rival",
  characteristics: ch,
  soak: 4,
  woundThreshold: 12,
  defense: { melee: 1, ranged: 0 },
  ...overrides,
});
async function put(sub: string, file: string, data: unknown) {
  const dir = join(root, "eldoria", sub);
  await mkdir(dir, { recursive: true });
  const p = join(dir, file);
  await writeFile(p, typeof data === "string" ? data : JSON.stringify(data));
  return p;
}
async function expectFail(p: string, re: RegExp) {
  expect(await validateNpcFile(p)).toEqual({
    ok: false,
    errors: [expect.stringMatching(re)],
  });
}

describe("validateNpcFile", () => {
  it("succeeds for a valid NPC JSON file without a portrait", async () => {
    const filePath = await put("npcs", "guard.json", npc());
    const res = await validateNpcFile(filePath);
    expect(res.ok && res.filePath).toBe(filePath);
    expect(res.ok && res.npc.name).toBe("City Guard");
  });

  it("returns an error when the file is missing or not a regular file", async () => {
    await expectFail(join(root, "missing.json"), /not found/i);
    await expectFail(root, /not a file/i);
  });

  it("returns an Invalid JSON error for malformed JSON", async () => {
    const p = await put("npcs", "broken.json", "{ bad");
    await expectFail(p, /^Invalid JSON: /);
  });

  it("returns field-level errors on Zod schema violations", async () => {
    const bad = npc({
      characteristics: { ...ch, brawn: 9 },
      woundThreshold: 0,
      portrait: "../s.png",
    });
    const res = await validateNpcFile(await put("npcs", "bad.json", bad));
    expect(res).toEqual({
      ok: false,
      errors: expect.arrayContaining([
        expect.stringMatching(/^characteristics\.brawn: /),
        expect.stringMatching(/^woundThreshold: /),
        expect.stringMatching(/^portrait: /),
      ]),
    });
  });

  it("verifies portrait exists in sibling assets dir and blocks symlink escape", async () => {
    const p = await put("npcs", "g.json", npc({ portrait: "guard.png" }));
    await expectFail(p, /^portrait: .*not found/i);
    await put("assets", "guard.png", "png");
    expect((await validateNpcFile(p)).ok).toBe(true);
    const outside = await put("", "scenario.md", "# Secret");
    await symlink(outside, join(root, "eldoria", "assets", "escape.png"));
    const esc = await put("npcs", "e.json", npc({ portrait: "escape.png" }));
    await expectFail(esc, /^portrait: .*escapes/i);
  });

  it("rejects portraits with unsupported image extensions", async () => {
    await put("assets", "guard.svg", "<svg/>");
    const p = await put("npcs", "g.json", npc({ portrait: "guard.svg" }));
    await expectFail(p, /^portrait: .*unsupported/i);
  });

  it("exits 0 on valid NPC and 1 with diagnostics on missing arg or invalid file", async () => {
    const entry = fileURLToPath(new URL("./validate-npc.ts", import.meta.url));
    const check = (args: string[], code: number, re: RegExp) => {
      const r = spawnSync(process.execPath, [entry, ...args], {
        encoding: "utf8",
      });
      expect(r.status).toBe(code);
      expect(code ? r.stderr : r.stdout).toMatch(re);
    };
    check([], 1, /usage/i);
    check([await put("npcs", "ok.json", npc())], 0, /City Guard/);
    check([await put("npcs", "bad.json", "{")], 1, /Invalid JSON/);
  });
});
