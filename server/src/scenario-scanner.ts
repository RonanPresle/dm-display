import { extractRuleRefs, type ValidationWarning } from "@dm-display/shared";
import { scopeOf, scopePath } from "./layout.ts";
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
