import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runCli } from "./format-data.ts";

let root = "";
let out: string[] = [];
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "dm-format-talents-"));
  out = [];
  vi.spyOn(process.stdout, "write").mockImplementation((s) => {
    out.push(String(s));
    return true;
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
}
const text = (path: string) => readFile(join(root, path), "utf8");
const canonical = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const run = () => runCli([], root);
const list = async (dir: string) =>
  (await readdir(join(root, dir), { recursive: true })).sort();

const talent = (id: string, tier = 1) => ({
  id,
  tier,
  activation: "passive",
  ranked: false,
  name: id,
  description: "Text.",
});

describe("format:data and a leftover common/talents/", () => {
  it("merges its files into common/talents.json and moves them to .trash/", async () => {
    await put("common/talents.json", { entries: [talent("kept")], extra: 1 });
    await put("common/talents/b.json", { entries: [talent("bravo")] });
    await put("common/talents/a.json", {
      $schema: "x",
      entries: [talent("alpha")],
    });

    expect(await run()).toBe(0);

    const merged = ["kept", "alpha", "bravo"].map((id) =>
      talent(id),
    );
    expect(await text("common/talents.json")).toBe(
      canonical({ entries: merged, extra: 1 }),
    );
    expect(await list("common")).toEqual(["talents.json"]);
    expect(await list(".trash/common/talents")).toEqual([
      "a.json",
      "b.json",
    ]);
    out = [];
    expect(await run()).toBe(0);
    expect(out.join("")).toContain("0 file(s) written, no warning.");
  });

  it("creates the catalog when there is none", async () => {
    await put("common/talents/a.json", { entries: [talent("alpha")] });
    expect(await run()).toBe(0);
    expect(await text("common/talents.json")).toBe(
      canonical({ entries: [talent("alpha")] }),
    );
  });

  it("leaves a file that fails its schema, merging the others", async () => {
    await put("common/talents/bad.json", '{"entries":[{"id":"x"}]}');
    await put("common/talents/good.json", { entries: [talent("alpha")] });

    expect(await run()).toBe(1);

    expect(await text("common/talents/bad.json")).toBe(
      '{"entries":[{"id":"x"}]}',
    );
    expect(await list("common/talents")).toEqual(["bad.json"]);
    expect(out.join("")).toContain("common/talents/bad.json: invalid");
    expect(await text("common/talents.json")).toContain('"alpha"');
  });

  it("leaves a file whose talent id is already taken by another text", async () => {
    await put("common/talents.json", { entries: [talent("alpha")] });
    // The same talent again is what a run cut short leaves: not a clash.
    await put("common/talents/again.json", { entries: [talent("alpha")] });
    await put("common/talents/clash.json", {
      entries: [talent("bravo"), talent("alpha", 2)],
    });

    expect(await run()).toBe(1);

    expect(await list("common/talents")).toEqual(["clash.json"]);
    expect(await text("common/talents.json")).toBe(
      canonical({ entries: [talent("alpha")] }),
    );
    expect(out.join("")).toContain(
      "common/talents/clash.json: duplicateTalentId (field=entries.1.id, id=alpha)",
    );
  });

  it("merges nothing into a catalog that fails its schema, and reports it once", async () => {
    await put("common/talents.json", "{");
    await put("common/talents/a.json", { entries: [talent("alpha")] });

    expect(await run()).toBe(1);

    expect(await text("common/talents.json")).toBe("{");
    expect(await list("common/talents")).toEqual(["a.json"]);
    expect(out.join("")).toContain("0 file(s) written, 1 warning(s).");
  });

  it("leaves the files of subfolders where they are, and reports them", async () => {
    await put("common/talents/a.json", { entries: [talent("alpha")] });
    await put("common/talents/custom/old/c.json", "not even JSON");
    expect(await run()).toBe(1);
    expect(await text("common/talents/custom/old/c.json")).toBe(
      "not even JSON",
    );
    expect(await text("common/talents.json")).toBe(
      canonical({ entries: [talent("alpha")] }),
    );
    expect(await list(".trash/common/talents")).toEqual(["a.json"]);
    expect(out.join("")).toContain(
      "common/talents/custom/old/c.json: talentSubfolderIgnored",
    );
  });

  it("never overwrites a file already in .trash/", async () => {
    await put(".trash/common/talents/a.json", "old");
    await put("common/talents/a.json", { entries: [talent("alpha")] });
    expect(await run()).toBe(0);
    expect(await text(".trash/common/talents/a.json")).toBe("old");
    expect(await list(".trash/common/talents")).toHaveLength(2);
  });
});

describe("format:data and a common/talents that is not a folder", () => {
  it("reports it and leaves it", async () => {
    await put("common/talents", "notes");
    expect(await run()).toBe(1);
    expect(out.join("")).toContain("common/talents: notADirectory");
    expect(await text("common/talents")).toBe("notes");
  });
});
