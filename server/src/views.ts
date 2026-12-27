import type {
  ApiIllustrationsResponse,
  ApiMusicResponse,
  ApiNpcsResponse,
  ApiRulesResponse,
  ApiScenarioResponse,
  ApiSkillsResponse,
  ApiTalentsResponse,
  ApiWorldsResponse,
  SkillEntry,
  TranslationReport,
  ValidationWarning,
} from "@dm-display/shared";
import type { Content, MergedPart, RulesPart } from "./content.ts";
import { validateNpcIds } from "./npc-refs.ts";
import {
  validateNpcRuleRefs,
  validateTalentRuleRefs,
  type Rules,
} from "./rules-scanner.ts";
import { unresolvedScenarioWarnings } from "./scenario-scanner.ts";

/**
 * An endpoint's body without its warnings: `app.ts` decides which warnings
 * each endpoint returns.
 */
type Body<T> = Omit<T, "warnings">;

/** The URL of an Illustration's image: the World route, or Common's. */
export function illustrationUrl(world: string | null, file: string): string {
  const path = file.split("/").map(encodeURIComponent).join("/");
  const base =
    world === null ? "/api/common" : `/api/worlds/${encodeURIComponent(world)}`;
  return `${base}/images/${path}`;
}

/** What NPCs and talents can cite: Rules and Skills, Official plus Custom. */
const citable = (rules: RulesPart, skills: MergedPart<SkillEntry>): Rules => ({
  states: rules.states,
  qualities: rules.qualities,
  skills: skills.items,
});

/** `GET /api/worlds`: each World, and whether it has a Scenario. */
export async function worldsView(
  content: Content,
): Promise<Body<ApiWorldsResponse>> {
  return { worlds: (await content.worlds()).items };
}

/** `GET /api/skills`: Official Skills, then Custom ones from Common. */
export async function skillsView(
  content: Content,
): Promise<Body<ApiSkillsResponse>> {
  return { skills: (await content.skills()).items };
}

/** `GET /api/rules`: Official Rules plus the fixed rule files. */
export async function rulesView(
  content: Content,
): Promise<Body<ApiRulesResponse>> {
  const { states, qualities, criticalInjuries } = await content.rules();
  return { states, qualities, criticalInjuries };
}

/** `GET /api/talents`: every talent, Official and Custom, by tier. */
export async function talentsView(
  content: Content,
): Promise<Body<ApiTalentsResponse>> {
  return { talents: (await content.talents()).items };
}

/** The talent files' warnings, and references to unknown Rules or talents. */
export async function talentWarnings(
  content: Content,
): Promise<ValidationWarning[]> {
  const [talents, rules, skills] = await Promise.all([
    content.talents(),
    content.rules(),
    content.skills(),
  ]);
  const cited = citable(rules, skills);
  const refs = validateTalentRuleRefs(talents.items, cited, talents.fileOf);
  return [...talents.warnings, ...refs];
}

/** `GET /api/npcs`: every World's NPCs. */
export async function npcsView(
  content: Content,
): Promise<Body<ApiNpcsResponse>> {
  return { npcs: (await content.npcs()).items };
}

/**
 * The NPC files' warnings, and references to unknown Rules, talents, Skills
 * or qualities.
 */
export async function npcWarnings(
  content: Content,
): Promise<ValidationWarning[]> {
  const [npcs, rules, skills, talents] = await Promise.all([
    content.npcs(),
    content.rules(),
    content.skills(),
    content.talents(),
  ]);
  const { items, fileOf } = npcs;
  const cited = citable(rules, skills);
  const refs = validateNpcRuleRefs(items, cited, talents.items, fileOf);
  const vocab = {
    skills: skills.items,
    talents: talents.items,
    qualities: rules.qualities,
  };
  const ids = validateNpcIds(items, vocab, fileOf);
  return [...npcs.warnings, ...refs, ...ids];
}

/** `GET /api/music`: Common's tracks, then each World's. */
export async function musicView(
  content: Content,
): Promise<Body<ApiMusicResponse>> {
  return { tracks: (await content.music()).items };
}

/**
 * `GET /api/illustrations`: every Illustration, flat across scopes, with a
 * server-built `url` instead of `file` and no `unresolvable` flag.
 */
export async function illustrationsView(
  content: Content,
): Promise<Body<ApiIllustrationsResponse>> {
  const { items } = await content.illustrations();
  return {
    illustrations: items.map((i) => ({
      id: i.id,
      world: i.world,
      url: illustrationUrl(i.world, i.file),
      title: i.title,
      category: i.category,
    })),
  };
}

/** `GET /api/translations`: the report alone. */
export async function translationsView(
  content: Content,
): Promise<TranslationReport> {
  return (await content.translations()).report;
}

/** `GET /api/worlds/<World>/scenario`: the Scenario's text. */
export const scenarioView = (markdown: string): Body<ApiScenarioResponse> => ({
  scenario: { markdown },
});

/**
 * The Scenario's References to no NPC of its own World, or to no resolvable
 * Illustration (unknown or duplicate id).
 */
export async function scenarioWarnings(
  content: Content,
  world: string,
  markdown: string,
): Promise<ValidationWarning[]> {
  const [npcs, illustrations] = await Promise.all([
    content.npcs(),
    content.illustrations(),
  ]);
  return unresolvedScenarioWarnings(
    markdown,
    world,
    npcs.items,
    illustrations.items,
  );
}
