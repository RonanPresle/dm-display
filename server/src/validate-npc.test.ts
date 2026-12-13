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
const fail = (re: RegExp) => ({
  ok: false,
  errors: [expect.stringMatching(re)],
});

describe("validateNpcFile", () => {
  it("succeeds for a valid NPC JSON file without a portrait", async () => {
    const filePath = await put("npcs", "guard.json", npc());
    const res = await validateNpcFile(filePath);
    expect(res.ok && res.filePath).toBe(filePath);
    expect(res.ok && res.npc.name).toBe("City Guard");
  });

  it("accepts a $schema key", async () => {
    const $schema = "../../schemas/npc.schema.json";
    const res = await validateNpcFile(
      await put("npcs", "g.json", npc({ $schema })),
    );
    expect(res.ok).toBe(true);
  });

  it("returns an error when the file is missing or not a regular file", async () => {
    const missing = join(root, "missing.json");
    expect(await validateNpcFile(missing)).toEqual(fail(/not found/i));
    expect(await validateNpcFile(root)).toEqual(fail(/not a file/i));
  });

  it("returns an Invalid JSON error for malformed JSON", async () => {
    const p = await put("npcs", "broken.json", "{ bad");
    expect(await validateNpcFile(p)).toEqual(fail(/^Invalid JSON: /));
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

  it("verifies portrait exists in sibling images dir and blocks symlink escape", async () => {
    const p = await put("npcs", "g.json", npc({ portrait: "pnj/guard.png" }));
    expect(await validateNpcFile(p)).toEqual(fail(/^portrait: .*not found/i));
    await put("assets/pnj", "guard.png", "png");
    expect(await validateNpcFile(p)).toEqual(fail(/^portrait: .*not found/i));
    await put("images/pnj", "guard.png", "png");
    expect((await validateNpcFile(p)).ok).toBe(true);
    const outside = await put("", "scenario.md", "# Secret");
    await symlink(outside, join(root, "eldoria", "images", "escape.png"));
    const esc = await put("npcs", "e.json", npc({ portrait: "escape.png" }));
    expect(await validateNpcFile(esc)).toEqual(fail(/^portrait: .*escapes/i));
  });

  it("rejects portraits with unsupported image extensions", async () => {
    await put("images", "guard.svg", "<svg/>");
    const p = await put("npcs", "g.json", npc({ portrait: "guard.svg" }));
    expect(await validateNpcFile(p)).toEqual(fail(/^portrait: .*unsupported/i));
  });

  it("exits 0 on valid NPC and 1 with diagnostics on missing arg or invalid file", async () => {
    const entry = fileURLToPath(new URL("./validate-npc.ts", import.meta.url));
    const run = (args: string[]) =>
      spawnSync(process.execPath, [entry, ...args], { encoding: "utf8" });
    const noArg = run([]);
    expect(noArg.status).toBe(1);
    expect(noArg.stderr).toMatch(/usage/i);
    const okPath = await put("npcs", "ok.json", npc());
    expect(run([okPath, okPath]).status).toBe(1);
    const ok = run([okPath]);
    expect(ok.status).toBe(0);
    expect(ok.stdout).toMatch(/City Guard/);
    const bad = run([await put("npcs", "bad.json", "{")]);
    expect(bad.status).toBe(1);
    expect(bad.stderr).toMatch(/Invalid JSON/);
  });
});
