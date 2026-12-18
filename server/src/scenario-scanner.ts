import { readFile } from "node:fs/promises";
import { dirname } from "node:path";
import {
  extractRuleRefs,
  type ApiScenarioResponse,
  type ValidationWarning,
} from "@dm-display/shared";
import { scanWorldNpcs } from "./scanner.ts";
import { worldScope } from "./layout.ts";
import { warning } from "./warnings.ts";

const NPCS = "npcs";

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
  const unresolved = new Set<string>();
  for (const ref of extractRuleRefs(markdown))
    if (ref.type === NPCS && !known.has(ref.id)) unresolved.add(ref.id);
  const path = `${worldScope(world)}/scenario.md`;
  return [...unresolved].map((id) =>
    warning(path, "unknownNpcReference", { ref: `${NPCS}:${id}` }),
  );
}

/** Reads `scenario.md` at `file` and checks its references against `world`. */
export async function readScenario(
  file: string,
  world: string,
): Promise<ApiScenarioResponse> {
  const markdown = await readFile(file, "utf8");
  const { npcs } = await scanWorldNpcs(dirname(file), world);
  const stems = npcs.map((n) => n.filename.slice(0, -".json".length));
  return {
    scenario: { markdown },
    warnings: unresolvedNpcWarnings(markdown, world, stems),
  };
}
