import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "../..");
const DOC_REF = /^(?:\.\.\/)+dm-display\/(schemas\/[\w-]+\.schema\.json)$/;

const files = (dir: string, ext: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path, ext);
    return path.endsWith(ext) ? [path] : [];
  });

// A regex, not `JSON.parse`: some fixtures are malformed on purpose.
const schemaOf = (json: string): string | undefined =>
  /"\$schema":\s*"([^"]+)"/.exec(json)?.[1];

it("each fixture $schema path reaches a generated schema", () => {
  const withSchema = files(join(ROOT, "e2e/fixtures/data"), ".json").filter(
    (file) => schemaOf(readFileSync(file, "utf8")) !== undefined,
  );
  expect(withSchema.length).toBeGreaterThan(0);
  const broken = withSchema.filter(
    (file) =>
      !existsSync(
        resolve(dirname(file), schemaOf(readFileSync(file, "utf8")) ?? ""),
      ),
  );
  expect(broken).toEqual([]);
});

// The docs show a DATA_DIR next to the clone: `<parent>/<DATA_DIR>/...` and
// `<parent>/dm-display/schemas/...`. An example under a heading that names its
// file (`### Example: \`common/music.json\``) must climb out of that file's
// folder, out of DATA_DIR, then into the clone.
it("each doc $schema example reaches a generated schema from its file", () => {
  const wrong: string[] = [];
  for (const doc of files(join(ROOT, "docs"), ".md")) {
    const text = readFileSync(doc, "utf8");
    const blocks = text.matchAll(
      /(?:### [^\n]*`(?:<DATA_DIR>\/)?([^`]+\.json)`[^\n]*\n\n)?```json\n([^]*?)```/g,
    );
    for (const [, file, body] of blocks) {
      const ref = schemaOf(body ?? "");
      if (ref === undefined) continue;
      const target = DOC_REF.exec(ref)?.[1];
      const climb = ref.split("../").length - 1;
      const expected = file === undefined ? climb : file.split("/").length;
      if (target === undefined || !existsSync(join(ROOT, target)))
        wrong.push(`${doc}: ${ref} is not a ../dm-display/schemas/ path`);
      else if (climb !== expected)
        wrong.push(`${doc}: ${ref} climbs ${climb} levels, needs ${expected}`);
    }
  }
  expect(wrong).toEqual([]);
});
