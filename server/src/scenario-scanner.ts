import { readFile } from "node:fs/promises";
import { dirname } from "node:path";
import {
  extractRuleRefs,
  type ApiScenarioResponse,
  type ValidationWarning,
} from "@dm-display/shared";
import { scanWorldNpcs } from "./scanner.ts";
import { listScopes, scopeOf, scopePath } from "./layout.ts";
import { readIllustrations } from "./illustrations-scanner.ts";
import { warning } from "./warnings.ts";

const NPCS = "npcs";
const ILLUSTRATIONS = "illustrations";

/** One warning per distinct `[[<type>:<id>]]` of the Scenario whose id is not in `known`. */
function unresolvedRefWarnings(
  markdown: string,
  world: string,
  type: string,
  known: ReadonlySet<string>,
  code: "unknownNpcReference" | "unknownIllustrationReference",
): ValidationWarning[] {
  const unresolved = new Set<string>();
  for (const ref of extractRuleRefs(markdown))
    if (ref.type === type && !known.has(ref.id)) unresolved.add(ref.id);
  const path = scopePath(scopeOf(world), "scenario.md");
  return [...unresolved].map((id) =>
    warning(path, code, { ref: `${type}:${id}` }),
  );
}

/**
 * One warning per distinct `[[npcs:<stem>]]` of the Scenario that names no
 * NPC of its own World. Markup ids are lowercase, so stems compare that way.
 */
export function unresolvedNpcWarnings(
  markdown: string,
  world: string,
  stems: readonly string[],
): ValidationWarning[] {
  const known = new Set(stems.map((s) => s.toLowerCase()));
  return unresolvedRefWarnings(
    markdown,
    world,
    NPCS,
    known,
    "unknownNpcReference",
  );
}

/**
 * One warning per distinct `[[illustrations:<id>]]` of the Scenario that names
 * no resolvable Illustration: unknown ids and ids the catalog flags as
 * duplicates alike.
 */
export function unresolvedIllustrationWarnings(
  markdown: string,
  world: string,
  resolvable: readonly string[],
): ValidationWarning[] {
  return unresolvedRefWarnings(
    markdown,
    world,
    ILLUSTRATIONS,
    new Set(resolvable),
    "unknownIllustrationReference",
  );
}

/**
 * Reads `scenario.md` at `file` and checks its references: NPCs against
 * `world`, Illustrations against the catalogs of `dataDir`. Catalog warnings
 * are not repeated here: `/api/illustrations` reports them.
 */
export async function readScenario(
  dataDir: string,
  file: string,
  world: string,
): Promise<ApiScenarioResponse> {
  const markdown = await readFile(file, "utf8");
  const [{ npcs }, { illustrations }] = await Promise.all([
    scanWorldNpcs(dirname(file), world),
    listScopes(dataDir).then((l) => readIllustrations(dataDir, l)),
  ]);
  const stems = npcs.map((n) => n.filename.slice(0, -".json".length));
  const ids = illustrations.filter((i) => !i.unresolvable).map((i) => i.id);
  return {
    scenario: { markdown },
    warnings: [
      ...unresolvedNpcWarnings(markdown, world, stems),
      ...unresolvedIllustrationWarnings(markdown, world, ids),
    ],
  };
}
