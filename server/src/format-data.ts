import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readDataDir } from "./data-dir-env.ts";
import { formatDataDir } from "./storage/format.ts";
import type { FormatReport } from "./storage/format-file.ts";
import { openDataDir } from "./storage/layout.ts";
import { formatWarning } from "./storage/warnings.ts";

const USAGE = "Usage: pnpm format:data (stop the server first)";

function print(root: string, { written, warnings }: FormatReport) {
  const count = warnings.length
    ? `${warnings.length} warning(s)`
    : "no warning";
  process.stdout.write(
    [
      `DATA_DIR: ${root}`,
      ...written.map((path) => `written: ${path}`),
      ...warnings.map(formatWarning),
      `${written.length} file(s) written, ${count}.`,
      "",
    ].join("\n"),
  );
}

/**
 * Rewrites DATA_DIR's JSON files in canonical form. The exit code is 1 when a
 * file was left because of a warning, or on a bad argument or an unusable
 * DATA_DIR.
 */
export async function runCli(
  argv: string[],
  dataDir: string | undefined,
): Promise<number> {
  if (argv.length > 0) {
    console.error(USAGE);
    return 1;
  }
  const open = await openDataDir(dataDir);
  if (!open.ok) {
    console.error(`DATA_DIR is not usable: ${open.error.code}`);
    return 1;
  }
  const report = await formatDataDir(open.data);
  print(open.data, report);
  return report.warnings.length ? 1 : 0;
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
