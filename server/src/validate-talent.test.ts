import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { validateTalentFile } from "./validate-talent.ts";

let root = "";
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "dm-validate-talent-"));
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(root, { recursive: true, force: true });
});

const tal = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  tier: 1,
  activation: "passive",
  ranked: true,
  fr: { name: `FR ${id}`, description: `Desc ${id}` },
  ...extra,
});
async function put(rel: string, data: unknown) {
  const p = join(root, rel);
  await mkdir(join(p, ".."), { recursive: true });
  await writeFile(p, typeof data === "string" ? data : JSON.stringify(data));
  return p;
}
const fail = (re: RegExp) => ({
  ok: false,
  errors: [expect.stringMatching(re)],
});

describe("validateTalentFile", () => {
  it("validates FR-only and bilingual custom talent files", async () => {
    const p = await put("talents/custom/camp.json", [
      tal("grit"),
      tal("parry", { en: { name: "Parry", description: "Reduce dmg." } }),
    ]);
    const res = await validateTalentFile(p);
    expect(res.ok && res.filePath).toBe(p);
    expect(res.ok && res.talents.map((t) => t.id)).toEqual(["grit", "parry"]);
  });

  it("rejects missing file and non-regular file", async () => {
    expect(await validateTalentFile(join(root, "nope.json"))).toEqual(
      fail(/^File not found: /),
    );
    expect(await validateTalentFile(root)).toEqual(fail(/^Not a file: /));
  });

  it("rejects invalid JSON", async () => {
    const p = await put("talents/custom/bad.json", "{ bad");
    expect(await validateTalentFile(p)).toEqual(fail(/^Invalid JSON: /));
  });

  it("reports formatted Zod errors for bad tier, missing locales, and non-array", async () => {
    const bad = [tal("a", { tier: 6 }), tal("b", { fr: undefined })];
    const r1 = await validateTalentFile(
      await put("talents/custom/z.json", bad),
    );
    expect(r1).toEqual({
      ok: false,
      errors: expect.arrayContaining([
        expect.stringMatching(/^0\.tier: /),
        expect.stringMatching(/^1: .*fr or en/i),
      ]),
    });
    const r2 = await validateTalentFile(await put("talents/custom/o.json", {}));
    expect(r2).toEqual(fail(/array/i));
  });

  it("rejects intra-file case-insensitive duplicate IDs", async () => {
    const p = await put("talents/custom/dup.json", [tal("grit"), tal("GRIT")]);
    expect(await validateTalentFile(p)).toEqual(
      fail(/^Duplicate talent id "grit" within file$/),
    );
  });

  it("detects cross-file duplicates in core and peer custom files while skipping self", async () => {
    const core = await put("talents/core.json", [tal("grit")]);
    await put("talents/custom/other.json", [{ bad: 1 }, { id: "PARRY" }]);
    expect((await validateTalentFile(core)).ok).toBe(true);
    const camp = await put("talents/custom/camp.json", [
      tal("grit"),
      tal("parry"),
    ]);
    expect(await validateTalentFile(camp)).toEqual({
      ok: false,
      errors: [
        'Duplicate talent id "grit" already defined in core.json',
        'Duplicate talent id "parry" already defined in custom/other.json',
      ],
    });
  });

  it("falls back to DATA_DIR from env or .env when file is outside talents/", async () => {
    const data = join(root, "data");
    await put("data/talents/core.json", [tal("grit")]);
    const out = await put("outside/camp.json", [tal("grit")]);
    const envFile = await put(".env", `DATA_DIR="${data}"\n`);
    vi.stubEnv("DATA_DIR", "");
    expect(await validateTalentFile(out, { envFile })).toEqual(
      fail(/already defined in core\.json/),
    );
    vi.stubEnv("DATA_DIR", data);
    expect(await validateTalentFile(out)).toEqual(
      fail(/already defined in core\.json/),
    );
  });
});
