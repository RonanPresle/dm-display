import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const run = promisify(execFile);
const OXLINT = join(import.meta.dirname, "../../node_modules/.bin/oxlint");
const PLUGIN = join(import.meta.dirname, "no-literal-props.ts");

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "dm-literal-props-"));
  const config = {
    jsPlugins: [PLUGIN],
    rules: { "dm-display/no-literal-props": "error" },
  };
  await writeFile(join(dir, ".oxlintrc.json"), JSON.stringify(config));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

/** The props oxlint reports in a one-line component. */
const flagged = async (jsx: string): Promise<string[]> => {
  await writeFile(join(dir, "x.tsx"), `export const X = () => ${jsx};\n`);
  const out = await run(OXLINT, ["-c", ".oxlintrc.json", "-f", "json"], {
    cwd: dir,
  }).catch((error: unknown) => {
    if (error instanceof Error && "stdout" in error) return error;
    throw error;
  });
  const { diagnostics } = JSON.parse(String(out.stdout)) as {
    diagnostics: { message: string }[];
  };
  return diagnostics.map((d) => d.message.replace(/^.*"(.+)".*$/, "$1"));
};

describe("no-literal-props", () => {
  it("flags a string written straight into a text prop", async () => {
    expect(
      await flagged(
        `<img aria-label="a" title={"t"} placeholder={\`p\`} alt="x" label="l" />`,
      ),
    ).toEqual(["aria-label", "title", "placeholder", "alt", "label"]);
  });

  it("flags words written around the values of a template string", async () => {
    expect(
      await flagged(
        `<img aria-label={\`Decrease \${label}\`} title={\`\${n} items\`} />`,
      ),
    ).toEqual(["aria-label", "title"]);
  });

  it("lets catalog text, computed values and other props through", async () => {
    expect(
      await flagged(
        `<img aria-label={tx.a} title={\`\${a}: \${b} \u00d7\`} alt="" className="c" id="i" />`,
      ),
    ).toEqual([]);
  });
});
