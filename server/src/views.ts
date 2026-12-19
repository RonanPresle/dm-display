import type {
  ApiNpcsResponse,
  ApiRulesResponse,
  ApiSkillsResponse,
  ApiTalentsResponse,
  SkillEntry,
  TranslationReport,
} from "@dm-display/shared";
import type { Content, MergedPart, RulesPart } from "./content.ts";
import { validateNpcIds } from "./npc-refs.ts";
import {
  validateNpcRuleRefs,
  validateTalentRuleRefs,
  type Rules,
} from "./rules-scanner.ts";

/** What NPCs and talents can cite: Rules and Skills, Official plus Custom. */
const citable = (rules: RulesPart, skills: MergedPart<SkillEntry>): Rules => ({
  states: rules.states,
  qualities: rules.qualities,
  skills: skills.items,
});

/** `GET /api/skills`: Official Skills, then Custom ones from Common. */
export async function skillsView(content: Content): Promise<ApiSkillsResponse> {
  const { items, warnings } = await content.skills();
  return { skills: items, warnings };
}

/** `GET /api/rules`: Official Rules plus the fixed rule files. */
export async function rulesView(content: Content): Promise<ApiRulesResponse> {
  const { states, qualities, criticalInjuries, warnings } =
    await content.rules();
  return { states, qualities, criticalInjuries, warnings };
}

/**
 * `GET /api/talents`: every talent, warning on bad files and on references to
 * unknown Rules or talents. Rule file warnings belong to `/api/rules`.
 */
export async function talentsView(
  content: Content,
): Promise<ApiTalentsResponse> {
  const [talents, rules, skills] = await Promise.all([
    content.talents(),
    content.rules(),
    content.skills(),
  ]);
  const cited = citable(rules, skills);
  const refs = validateTalentRuleRefs(talents.items, cited, talents.fileOf);
  return { talents: talents.items, warnings: [...talents.warnings, ...refs] };
}

/**
 * `GET /api/npcs`: every World's NPCs, warning on bad files and on references
 * to unknown Rules, talents, Skills or qualities. Rule, talent and Skill file
 * warnings belong to their own endpoints.
 */
export async function npcsView(content: Content): Promise<ApiNpcsResponse> {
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
  return { npcs: items, warnings: [...npcs.warnings, ...refs, ...ids] };
}

/**
 * `GET /api/translations`: the report alone. Its warnings already come with
 * the other endpoints.
 */
export async function translationsView(
  content: Content,
): Promise<TranslationReport> {
  return (await content.translations()).report;
}
