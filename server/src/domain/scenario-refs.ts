import {
  createReferenceResolver,
  type NpcRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { scopeOf, scopePath } from "../storage/layout.ts";
import { warning } from "../storage/warnings.ts";

const CODES = {
  npcs: "unknownNpcReference",
  illustrations: "unknownIllustrationReference",
} as const;

/**
 * One warning per distinct `[[npcs:<stem>]]` of the Scenario that names no
 * NPC of its own World, then per distinct `[[illustrations:<id>]]` that names
 * no resolvable Illustration: unknown ids and duplicate ids alike (ADR 0004).
 * Other References of a Scenario stay silent.
 */
export function unresolvedScenarioWarnings(
  markdown: string,
  world: string,
  npcs: readonly NpcRecord[],
  illustrations: readonly { id: string }[],
): ValidationWarning[] {
  const resolver = createReferenceResolver({
    states: [],
    qualities: [],
    skills: [],
    talents: [],
    npcs: { world, all: npcs },
    illustrations,
  });
  const unresolved = resolver.unresolved(markdown);
  const path = scopePath(scopeOf(world), "scenario.md");
  return (["npcs", "illustrations"] as const).flatMap((type) =>
    unresolved
      .filter((r) => r.type === type)
      .map((r) => warning(path, CODES[type], { ref: `${type}:${r.id}` })),
  );
}
