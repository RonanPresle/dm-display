import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import type { TranslationReport } from "@dm-display/shared";
import { openDataDir } from "./layout.ts";
import { scanTranslations } from "./translations-scanner.ts";

const USAGE = "Usage: pnpm validate:translations [--json]";

/** The report for people: missing fields grouped by file, then the totals. */
export function formatReport({ coverage, missing }: TranslationReport): string {
  const lines: string[] = [];
  let file = "";
  for (const m of missing) {
    if (m.file !== file) lines.push((file = m.file));
    lines.push(`  ${m.name}`, ...m.fields.map((f) => `    ${f.path}: ${f.fr}`));
  }
  if (!lines.length)
    lines.push("Every French text has an English translation.");
  lines.push("");
  for (const c of coverage)
    lines.push(`${c.resource}: ${c.translated} / ${c.total} translated`);
  return `${lines.join("\n")}\n`;
}

/**
 * Prints the Translation coverage of `dataDir`. Missing Translations are a
 * report, not a failure: the exit code is 0 unless DATA_DIR is unusable.
 */
export async function runCli(
  argv: string[],
  dataDir: string | undefined,
): Promise<number> {
  const json = argv.length === 1 && argv[0] === "--json";
  if (argv.length > 0 && !json) {
    console.error(USAGE);
    return 1;
  }
  const open = await openDataDir(dataDir);
  if (!open.ok) {
    console.error(`DATA_DIR is not usable: ${open.error.code}`);
    return 1;
  }
  const { report, warnings } = await scanTranslations(open.data);
  if (warnings.length)
    console.error(
      `${warnings.length} validation warning(s): invalid entries are not counted; run pnpm validate:* first.`,
    );
  process.stdout.write(
    json ? `${JSON.stringify(report)}\n` : formatReport(report),
  );
  return 0;
}

/** DATA_DIR from the environment, else from `.env` in the working folder. */
async function readDataDir(): Promise<string | undefined> {
  const env = process.env.DATA_DIR?.trim();
  if (env) return resolve(env);
  const envFile = resolve(".env");
  const text = await readFile(envFile, "utf8").catch(() => "");
  const v = parseEnv(text).DATA_DIR?.trim();
  return v ? resolve(dirname(envFile), v) : undefined;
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
