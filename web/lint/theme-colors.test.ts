import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const run = promisify(execFile);
const OXLINT = join(import.meta.dirname, "../../node_modules/.bin/oxlint");
const PLUGIN = join(import.meta.dirname, "plugin.ts");

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "dm-theme-colors-"));
  const config = {
    jsPlugins: [PLUGIN],
    rules: { "dm-display/theme-colors": "error" },
  };
  await writeFile(join(dir, ".oxlintrc.json"), JSON.stringify(config));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

/** The class names oxlint reports in a one-line module. */
const flagged = async (source: string): Promise<string[]> => {
  await writeFile(join(dir, "x.tsx"), `${source}\n`);
  const out = await run(OXLINT, ["-c", ".oxlintrc.json", "-f", "json"], {
    cwd: dir,
  }).catch((error: unknown) => {
    if (error instanceof Error && "stdout" in error) return error;
    throw error;
  });
  const { diagnostics } = JSON.parse(String(out.stdout)) as {
    diagnostics: { message: string }[];
  };
  return diagnostics.map((d) => d.message.replace(/^[^"]*"([^"]+)".*$/, "$1"));
};

describe("theme-colors", () => {
  it("flags Tailwind palette colours in class strings and templates", async () => {
    expect(
      await flagged(
        'export const A = "rounded border-slate-800 p-2";\n' +
          "export const B = (x: string) => `${x} hover:bg-red-950/40`;\n" +
          'export const C = "focus-visible:ring-amber-400";',
      ),
    ).toEqual(["border-slate-800", "bg-red-950", "ring-amber-400"]);
  });

  it("flags the dark: variant", async () => {
    expect(
      await flagged('export const A = "text-text dark:text-neutral-200";'),
    ).toEqual(["dark:text-neutral-200"]);
  });

  it("lets theme tokens and ordinary words through", async () => {
    expect(
      await flagged(
        'export const A = "border-divider bg-surface text-neutral-700 hover:bg-accent/12 text-accent-2-600";\n' +
          'export const B = "Pick a red-ish colour for the dark room";\n' +
          'export const C = "orange";',
      ),
    ).toEqual([]);
  });
});
