/**
 * The warnings of one entry, one function per type: what a single-entry GET
 * (and later a write) returns with it. An Official entry has no file and gets
 * none.
 */
import {
  markupTexts,
  ruleTextFields,
  skillTextFields,
  talentTextFields,
  type NpcRecord,
  type RuleEntry,
  type SkillEntry,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import type { Illustration } from "../storage/illustrations-scanner.ts";
import type { Content } from "./content.ts";
import { validateNpcIds } from "./npc-refs.ts";
import { validateNpcRuleRefs, validateRefs } from "./rules-scanner.ts";

/** What References can name: Rules, Skills and talents. */
async function vocabulary(content: Content) {
  const [rules, skills, talents] = await Promise.all([
    content.rules(),
    content.skills(),
    content.talents(),
  ]);
  const { states, qualities } = rules;
  return { states, qualities, skills: skills.items, talents: talents.items };
}

/** The References of `texts` that do not resolve, on the entry's file. */
async function textWarnings(
  content: Content,
  texts: string[],
  path: string | undefined,
): Promise<ValidationWarning[]> {
  if (path === undefined) return [];
  const { talents, ...rules } = await vocabulary(content);
  return validateRefs(texts, path, rules, talents);
}

export async function talentEntryWarnings(
  content: Content,
  talent: TalentRecord,
): Promise<ValidationWarning[]> {
  const { fileOf } = await content.talents();
  const texts = markupTexts(talentTextFields(talent));
  return textWarnings(content, texts, fileOf(talent));
}

export async function skillEntryWarnings(
  content: Content,
  skill: SkillEntry,
): Promise<ValidationWarning[]> {
  const { fileOf } = await content.skills();
  const texts = markupTexts(skillTextFields(skill));
  return textWarnings(content, texts, fileOf(skill));
}

/** A state's or a quality's. */
export async function ruleEntryWarnings(
  content: Content,
  rule: RuleEntry,
): Promise<ValidationWarning[]> {
  const { fileOf } = await content.rules();
  const texts = markupTexts(ruleTextFields(rule));
  return textWarnings(content, texts, fileOf(rule));
}

export async function illustrationEntryWarnings(
  content: Content,
  illustration: Illustration,
): Promise<ValidationWarning[]> {
  const { warnings, fileOf, dropped } = await content.illustrations();
  const fault = dropped.get(illustration);
  if (fault) return [fault];
  if (!illustration.unresolvable) return [];
  // One warning per entry that shares the id: keep this catalog's.
  const own = warnings.find(
    (w) =>
      w.code === "duplicateIllustrationId" &&
      w.path === fileOf(illustration) &&
      w.params["id"] === illustration.id,
  );
  return own ? [own] : [];
}

/** The NPC file's own warnings, then its unknown References and ids. */
export async function npcEntryWarnings(
  content: Content,
  npc: NpcRecord,
): Promise<ValidationWarning[]> {
  const [{ warnings, fileOf }, { talents, ...rules }] = await Promise.all([
    content.npcs(),
    vocabulary(content),
  ]);
  const path = fileOf(npc);
  return [
    ...warnings.filter((w) => w.path === path),
    ...validateNpcRuleRefs([npc], rules, talents, fileOf),
    ...validateNpcIds([npc], { ...rules, talents }, fileOf),
  ];
}
