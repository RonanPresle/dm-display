import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { illustrationReportSchema } from "@dm-display/shared";

const entry = fileURLToPath(
  new URL("./validate-illustrations.ts", import.meta.url),
);
let root = "";
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "dm-validate-illustrations-"));
});
afterEach(() => rm(root, { recursive: true, force: true }));

async function put(path: string, data: unknown) {
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(
    join(root, path),
    typeof data === "string" ? data : JSON.stringify(data),
  );
}
const run = (args: string[], env: Record<string, string> = {}) => {
  const { DATA_DIR: _, ...rest } = process.env;
  const r = spawnSync(process.execPath, [entry, ...args], {
    cwd: root,
    encoding: "utf8",
    env: { ...rest, ...env },
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
const DATA = () => ({ DATA_DIR: join(root, "data") });
const map = {
  id: "tavern",
  file: "t.png",
  title: { fr: "La taverne", en: "The tavern" },
  category: "map",
};
const tale = {
  id: "tale",
  file: "tale.jpg",
  title: "Un conte",
  category: "lore",
};

describe("validate:illustrations", () => {
  it("exits 0 and counts the Illustrations when the catalogs are valid", async () => {
    await put("data/common/illustrations.json", { entries: [map] });
    await put("data/common/images/t.png", "x");
    const { code, out } = run([], DATA());
    expect(code).toBe(0);
    expect(out).toBe("1 illustration(s), no warning.\n");
  });

  it("exits 0 and says so when no scope has a catalog", async () => {
    await mkdir(join(root, "data"));
    expect(run([], DATA())).toMatchObject({
      code: 0,
      out: "0 illustration(s), no warning.\n",
    });
  });

  it("lists each warning with its catalog and exits 1", async () => {
    await put("data/common/illustrations.json", {
      entries: [
        map,
        { ...tale, category: "monster" },
        { ...tale, file: "../a.png" },
      ],
    });
    await put("data/common/images/t.png", "x");
    const { code, out } = run([], DATA());
    expect(code).toBe(1);
    expect(out).toBe(
      [
        "common/illustrations.json: invalidValue (field=entries.1.category)",
        "common/illustrations.json: unsafeIllustrationFile (field=entries.2.file)",
        "1 illustration(s), 2 warning(s).",
        "",
      ].join("\n"),
    );
  });

  it("covers unreadable JSON, a missing file and a duplicate id", async () => {
    await put("data/common/illustrations.json", "{");
    await put("data/worlds/a/illustrations.json", { entries: [map, tale] });
    await put("data/worlds/a/images/t.png", "x");
    await put("data/worlds/b/illustrations.json", { entries: [map] });
    await put("data/worlds/b/images/t.png", "x");
    const { code, out } = run([], DATA());
    expect(code).toBe(1);
    expect(out).toContain(
      "common/illustrations.json: invalidJson (line=1, column=2)",
    );
    expect(out).toContain(
      "worlds/a/illustrations.json: illustrationFileMissing (field=entries.1.file, file=tale.jpg)",
    );
    expect(out).toContain(
      "worlds/b/illustrations.json: duplicateIllustrationId (field=entries.0.id, id=tavern)",
    );
  });

  it("prints the same as JSON with --json, with the translation report", async () => {
    await put("data/common/illustrations.json", {
      entries: [map, { ...map, id: "tale2", file: "u.png", title: "Un conte" }],
    });
    await put("data/common/images/t.png", "x");
    await put("data/common/images/u.png", "x");
    await put("data/worlds/w/illustrations.json", { entries: [{ ...map }] });
    await put("data/worlds/w/images/t.png", "x");
    await writeFile(join(root, ".env"), "DATA_DIR=data\n");
    const { code, out } = run(["--json"]);
    expect(code).toBe(1);
    const report = illustrationReportSchema.parse(JSON.parse(out));
    expect(report.valid).toBe(false);
    expect(report.illustrations).toEqual([
      { id: "tavern", world: null, unresolvable: true },
      { id: "tale2", world: null, unresolvable: false },
      { id: "tavern", world: "w", unresolvable: true },
    ]);
    expect(report.warnings.map((w) => w.code)).toEqual([
      "duplicateIllustrationId",
      "duplicateIllustrationId",
    ]);
    expect(report.translations.coverage).toContainEqual({
      resource: "illustrations",
      translated: 2,
      total: 3,
    });
    expect(report.translations.missing.map((m) => m.name)).toEqual([
      "Un conte",
    ]);
  });

  it("fails on an unknown argument or an unusable DATA_DIR", () => {
    expect(run(["--xml"], DATA()).code).toBe(1);
    expect(run([], { DATA_DIR: join(root, "nope") })).toMatchObject({
      code: 1,
      err: expect.stringContaining("dataDirMissing"),
    });
  });
});
