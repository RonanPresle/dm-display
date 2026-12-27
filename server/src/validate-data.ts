import { realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { ValidationWarning } from "@dm-display/shared";
import { contentWarnings } from "./domain/list-views.ts";
import { openContent } from "./domain/content.ts";
import { readDataDir } from "./data-dir-env.ts";
import { openDataDir } from "./storage/layout.ts";
import { formatWarning } from "./storage/warnings.ts";

const USAGE = "Usage: pnpm validate:data [<path>…] [--json]";

/** A target as warnings name it: relative to DATA_DIR, `""` for DATA_DIR itself. */
async function targetOf(
  root: string,
  path: string,
): Promise<{ ok: true; rel: string } | { ok: false; error: string }> {
  const real = await realpath(resolve(path)).catch(() => undefined);
  if (!real) return { ok: false, error: `Not found: ${path}` };
  const rel = relative(root, real);
  if (rel.startsWith("..") || isAbsolute(rel))
    return { ok: false, error: `${path} is not under DATA_DIR (${root})` };
  return { ok: true, rel: rel.split(sep).join("/") };
}

/** Whether the warning is about the target file, or a file in the target folder. */
const isAbout = (w: ValidationWarning, rel: string) =>
  rel === "" || w.path === rel || w.path.startsWith(`${rel}/`);

function print(warnings: ValidationWarning[], json: boolean) {
  if (json) {
    const report = { valid: warnings.length === 0, warnings };
    process.stdout.write(`${JSON.stringify(report)}\n`);
    return;
  }
  const count = warnings.length
    ? `${warnings.length} warning(s).`
    : "no warning.";
  process.stdout.write([...warnings.map(formatWarning), count, ""].join("\n"));
}

/**
 * Prints DATA_DIR's warnings (the API's checks) about the target files or
 * folders, every warning without a target; `--json` prints
 * `{ valid, warnings }`. The exit code is 1 when there is a warning, a bad
 * argument or an unusable DATA_DIR, so an authoring skill can loop until it
 * is 0.
 */
export async function runCli(
  argv: string[],
  dataDir: string | undefined,
): Promise<number> {
  const json = argv.includes("--json");
  const paths = argv.filter((a) => a !== "--json");
  if (paths.some((p) => p.startsWith("--") || p.trim() === "")) {
    console.error(USAGE);
    return 1;
  }
  const open = await openDataDir(dataDir);
  if (!open.ok) {
    console.error(`DATA_DIR is not usable: ${open.error.code}`);
    return 1;
  }
  const targets = await Promise.all(paths.map((p) => targetOf(open.data, p)));
  const rels: string[] = [];
  for (const t of targets) {
    if (!t.ok) {
      console.error(t.error);
      return 1;
    }
    rels.push(t.rel);
  }
  const all = await contentWarnings(openContent(open.data));
  const warnings = rels.length
    ? all.filter((w) => rels.some((rel) => isAbout(w, rel)))
    : all;
  print(warnings, json);
  return warnings.length ? 1 : 0;
}

const arg1 = process.argv[1];
if (arg1 && resolve(arg1) === fileURLToPath(import.meta.url))
  void readDataDir()
    .then((dir) => runCli(process.argv.slice(2), dir))
    .then(
      (code) => (process.exitCode = code),
      (err: unknown) => {
        console.error(err);
        process.exitCode = 1;
      },
    );
