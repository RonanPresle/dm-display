import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { TranslationReport } from "@dm-display/shared";
import { readDataDir } from "./data-dir-env.ts";
import { openDataDir } from "./storage/layout.ts";
import { openContent } from "./domain/content.ts";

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
  const { report, warnings } = await openContent(open.data).translations();
  if (warnings.length)
    console.error(
      `${warnings.length} validation warning(s): invalid entries are not counted; run pnpm validate:* first.`,
    );
  process.stdout.write(
    json ? `${JSON.stringify(report)}\n` : formatReport(report),
  );
  return 0;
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
