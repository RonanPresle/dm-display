import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runCli, validateTalentFile as val } from "./validate-talent.ts";

let root = "";
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "dm-vt-"));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  return rm(root, { recursive: true, force: true });
});
const text = { name: "N", description: "D" };
const b = { tier: 1, activation: "passive", ranked: true, ...text };
const tal = (id: string, x = {}) => ({ ...b, id, ...x });
async function put(rel: string, data: unknown) {
  const p = join(root, rel);
  await mkdir(join(p, ".."), { recursive: true });
  const file = Array.isArray(data)
    ? { $schema: "x.json", entries: data }
    : data;
  await writeFile(p, typeof file === "string" ? file : JSON.stringify(file));
  return p;
}
const tp = (f: string, d: unknown) => put(`talents/${f}`, d);
const m = (r: RegExp) => expect.stringMatching(r);
const bad = (r: RegExp) => ({ ok: false, errors: [m(r)] });

describe("validateTalentFile", () => {
  it("validates French-only, bilingual and English-only talent text", async () => {
    const name = { fr: "Parade", en: "Parry" };
    const description = { en: "Reduce dmg." };
    const parry = tal("parry", { name, description });
    const p = await tp("custom/c.json", [tal("grit"), parry]);
    const res = await val(p);
    expect(res.ok && res.filePath).toBe(p);
    expect(res.ok && res.talents.map((t) => t.id)).toEqual(["grit", "parry"]);
  });
  it("rejects missing file and non-regular file", async () => {
    const miss = await val(join(root, "nope.json"));
    expect(miss).toEqual(bad(/^File not found: /));
    expect(await val(root)).toEqual(bad(/^Not a file: /));
  });
  it("rejects invalid JSON", async () => {
    const p = await tp("custom/b.json", "{ bad");
    expect(await val(p)).toEqual(bad(/^Invalid JSON: /));
  });
  it("reports Zod errors for bad tier, missing text, and non-array", async () => {
    const xs = [tal("a", { tier: 6 }), tal("b", { name: {} })];
    expect(await val(await tp("custom/z.json", xs))).toEqual({
      ok: false,
      errors: expect.arrayContaining([
        m(/^entries\.0\.tier: /),
        m(/^entries\.1\.name: /),
      ]),
    });
    expect(await val(await tp("custom/o.json", {}))).toEqual(bad(/^entries: /));
  });
  it("rejects the old top-level array", async () => {
    const old = await tp("custom/old.json", JSON.stringify([tal("grit")]));
    expect(await val(old)).toEqual(bad(/old format.*\{ "entries"/i));
  });
  it("rejects intra-file case-insensitive duplicate IDs", async () => {
    const r = await val(await tp("custom/d.json", [tal("grit"), tal("GRIT")]));
    expect(r).toEqual(bad(/^Duplicate talent id "grit" within file$/));
  });
  it("detects cross-file duplicates in core and peer custom while skipping self", async () => {
    const core = await tp("core.json", [tal("grit")]);
    await tp("broken.json", "{");
    await tp("custom/other.json", [{ bad: 1 }, { id: "PARRY" }]);
    expect((await val(core)).ok).toBe(true);
    const r = await val(await tp("custom/c.json", [tal("grit"), tal("parry")]));
    expect(r).toEqual({
      ok: false,
      errors: [
        'Duplicate talent id "grit" already defined in core.json',
        'Duplicate talent id "parry" already defined in custom/other.json',
      ],
    });
  });
  it("falls back to DATA_DIR from env or .env outside talents/", async () => {
    const data = join(root, "data");
    await put("data/common/talents/core.json", [tal("grit")]);
    const out = await put("out/c.json", [tal("grit")]);
    const envFile = await put(".env", `DATA_DIR="${data}"\n`);
    vi.stubEnv("DATA_DIR", "");
    expect(await val(out, { envFile })).toEqual(bad(/defined in core\.json/));
    vi.stubEnv("DATA_DIR", data);
    expect(await val(out)).toEqual(bad(/defined in core\.json/));
  });
  it("runCli returns 0 on valid file and 1 with usage/errors otherwise", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await runCli([])).toBe(1);
    expect(err).toHaveBeenCalledWith("Usage: pnpm validate:talent <path>");
    const ok = await tp("custom/ok.json", [tal("grit")]);
    expect(await runCli([ok])).toBe(0);
    expect(log).toHaveBeenCalledWith(`Valid talents (1): ${ok}`);
    expect(await runCli([await tp("custom/bad.json", "{")])).toBe(1);
    expect(err).toHaveBeenCalledWith(m(/^Invalid JSON: /));
  });
});
