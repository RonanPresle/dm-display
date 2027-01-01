import type { ValidationWarning } from "@dm-display/shared";
import type { Content } from "./content.ts";
import {
  npcEntryWarnings,
  ruleEntryWarnings,
  skillEntryWarnings,
  talentEntryWarnings,
} from "./entry-warnings.ts";
import {
  illustrationsView,
  musicView,
  npcsView,
  rulesView,
  skillsView,
  talentsView,
  translationsView,
  worldsView,
} from "./views.ts";

type Warnings = (content: Content) => Promise<ValidationWarning[]>;
const warningsOf =
  (part: (content: Content) => Promise<{ warnings: ValidationWarning[] }>) =>
  async (content: Content) =>
    (await part(content)).warnings;

/** A part's file warnings, then those of each of its items. */
const withEntries =
  <T>(
    part: (content: Content) => Promise<{
      items: T[];
      warnings: ValidationWarning[];
    }>,
    ofEntries: (content: Content, items: T[]) => Promise<ValidationWarning[]>,
  ) =>
  async (content: Content) => {
    const { items, warnings } = await part(content);
    return [...warnings, ...(await ofEntries(content, items))];
  };

/** An endpoint's body with the warnings it returns. */
const withWarnings =
  <B extends object>(view: (content: Content) => Promise<B>, own: Warnings) =>
  async (content: Content) => {
    const [body, warnings] = await Promise.all([view(content), own(content)]);
    return { ...body, warnings };
  };

/** The warnings each endpoint returns: each warning belongs to one endpoint. */
const WARNINGS = {
  worlds: warningsOf((c) => c.worlds()),
  skills: withEntries((c) => c.skills(), skillEntryWarnings),
  rules: withEntries((c) => c.rules(), ruleEntryWarnings),
  talents: withEntries((c) => c.talents(), talentEntryWarnings),
  npcs: withEntries((c) => c.npcs(), npcEntryWarnings),
  music: warningsOf((c) => c.music()),
  illustrations: warningsOf((c) => c.illustrations()),
} satisfies Record<string, Warnings>;

/**
 * Every warning of DATA_DIR, each once: what the endpoints return, the
 * Scenarios' References aside. The `validate:*` commands print these.
 */
export async function contentWarnings(
  content: Content,
): Promise<ValidationWarning[]> {
  const all = Object.values(WARNINGS).map((own) => own(content));
  return (await Promise.all(all)).flat();
}

/**
 * Every list view read from the request's {@link Content}, and the warnings it
 * returns. A warning is returned by one endpoint only, so the warnings drawer
 * lists it once: `worlds/` warnings come with `worlds` alone, file
 * warnings with the endpoint of their kind. `translations` returns none
 * (the report only); the Scenario returns its unresolved References
 * ({@link scenarioWarnings}).
 */
export const LIST_VIEWS = {
  worlds: withWarnings(worldsView, WARNINGS.worlds),
  skills: withWarnings(skillsView, WARNINGS.skills),
  rules: withWarnings(rulesView, WARNINGS.rules),
  talents: withWarnings(talentsView, WARNINGS.talents),
  npcs: withWarnings(npcsView, WARNINGS.npcs),
  music: withWarnings(musicView, WARNINGS.music),
  illustrations: withWarnings(illustrationsView, WARNINGS.illustrations),
  translations: translationsView,
};
