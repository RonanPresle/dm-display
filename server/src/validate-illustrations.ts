import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  illustrationTranslatables,
  illustrationReportSchema,
  translationReport,
  type ValidationWarning,
} from "@dm-display/shared";
import { readDataDir } from "./data-dir-env.ts";
import { openContent } from "./content.ts";
import { openDataDir } from "./layout.ts";

const USAGE = "Usage: pnpm validate:illustrations [--json]";

const formatWarning = ({ path, code, params }: ValidationWarning) => {
  const details = Object.entries(params).map(([k, v]) => `${k}=${v}`);
  return `${path}: ${code}${details.length ? ` (${details.join(", ")})` : ""}`;
};

/**
 * Prints the catalogs' warnings, or a JSON report with `--json`. The exit
 * code is 1 when there is a warning or DATA_DIR is unusable, so an authoring
 * skill can loop until it is 0.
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
  const content = openContent(open.data);
  const [worlds, catalogs] = await Promise.all([
    content.worlds(),
    content.illustrations(),
  ]);
  const illustrations = catalogs.items;
  // A bad `worlds/` hides every World's catalog, so it is reported here too.
  const warnings = [...worlds.warnings, ...catalogs.warnings];
  if (json) {
    const report = illustrationReportSchema.parse({
      valid: warnings.length === 0,
      illustrations: illustrations.map((i) => ({
        id: i.id,
        world: i.world,
        unresolvable: i.unresolvable,
      })),
      warnings,
      translations: translationReport(
        illustrationTranslatables(
          illustrations.map((i) => ({
            ...i,
            catalog: catalogs.fileOf(i),
          })),
        ),
      ),
    });
    process.stdout.write(`${JSON.stringify(report)}\n`);
  } else {
    const count = warnings.length
      ? `${warnings.length} warning(s)`
      : "no warning";
    process.stdout.write(
      [
        ...warnings.map(formatWarning),
        `${illustrations.length} illustration(s), ${count}.`,
        "",
      ].join("\n"),
    );
  }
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
