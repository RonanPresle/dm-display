import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runCli } from "./validate-data.ts";

let root = "";
let out: string[] = [];
let err: string[] = [];
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "dm-validate-data-"));
  out = [];
  err = [];
  vi.spyOn(process.stdout, "write").mockImplementation((s) => {
    out.push(String(s));
    return true;
  });
  vi.spyOn(console, "error").mockImplementation((s: unknown) => {
    err.push(String(s));
  });
});
afterEach(async () => {
  vi.restoreAllMocks();
  await rm(root, { recursive: true, force: true });
});

async function put(path: string, data: unknown) {
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(
    join(root, path),
    typeof data === "string" ? data : JSON.stringify(data),
  );
  return join(root, path);
}
const run = (...argv: string[]) => runCli(argv, root);

/** Two broken files: an NPC and the talent file. */
async function twoBrokenFiles() {
  const npc = await put("worlds/w/npcs/guard.json", "{");
  const talents = await put("common/talents.json", [{ id: "x" }]);
  return { npc, talents };
}

describe("validate:data", () => {
  it("exits 0 and says so when DATA_DIR has no warning", async () => {
    await mkdir(join(root, "worlds"));
    expect(await run()).toBe(0);
    expect(out.join("")).toBe("no warning.\n");
  });

  it("prints every warning as <path>: <code> (<params>) and exits 1", async () => {
    await twoBrokenFiles();
    expect(await run()).toBe(1);
    expect(out.join("")).toBe(
      [
        "common/talents.json: catalogFileIsArray",
        "worlds/w/npcs/guard.json: invalidJson (line=1, column=2)",
        "2 warning(s).",
        "",
      ].join("\n"),
    );
  });

  it("prints only the warnings of the target files or folders", async () => {
    const { npc } = await twoBrokenFiles();
    expect(await run(npc)).toBe(1);
    expect(out.join("")).toBe(
      "worlds/w/npcs/guard.json: invalidJson (line=1, column=2)\n1 warning(s).\n",
    );
    out = [];
    expect(await run(join(root, "common"))).toBe(1);
    expect(out.join("")).toMatch(/^common\/talents\.json: /);
  });

  it("exits 0 when the target has no warning, even if another file has", async () => {
    await put("common/talents.json", [{ id: "x" }]);
    await mkdir(join(root, "worlds/w"), { recursive: true });
    expect(await run(join(root, "worlds"))).toBe(0);
    expect(out.join("")).toBe("no warning.\n");
  });

  it("prints { valid, warnings } with --json", async () => {
    const { talents } = await twoBrokenFiles();
    expect(await run("--json", talents)).toBe(1);
    expect(JSON.parse(out.join(""))).toEqual({
      valid: false,
      warnings: [
        {
          path: "common/talents.json",
          code: "catalogFileIsArray",
          params: {},
        },
      ],
    });
  });

  it("checks each entry of common/talents.json", async () => {
    const file = await put("common/talents.json", { entries: [{ id: "x" }] });
    expect(await run(file)).toBe(1);
    expect(out.join("")).toMatch(/^common\/talents\.json: .*entries\.0\.tier/);
  });

  it("rejects an unknown flag, a path outside DATA_DIR, a missing path and an unusable DATA_DIR", async () => {
    expect(await run("--xml")).toBe(1);
    expect(err.at(-1)).toMatch(/^Usage: pnpm validate:data/);
    expect(await run(tmpdir())).toBe(1);
    expect(err.at(-1)).toMatch(/not under DATA_DIR/);
    expect(await run(join(root, "nope.json"))).toBe(1);
    expect(err.at(-1)).toMatch(/not found/i);
    expect(await runCli([], join(root, "nope"))).toBe(1);
    expect(err.at(-1)).toMatch(/dataDirMissing/);
    expect(out).toEqual([]);
  });
});
