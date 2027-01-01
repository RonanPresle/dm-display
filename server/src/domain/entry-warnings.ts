/**
 * The warnings of entries beyond those of their file, one function per type.
 * A list endpoint asks for all its items, a single-entry GET or a write for
 * one, so both tell the same. An Official entry has no file and gets none: the
 * shared integrity test checks those texts.
 */
import {
  createReferenceResolver,
  markupTexts,
  npcTextFields,
  ruleTextFields,
  skillTextFields,
  talentTextFields,
  type NpcRecord,
  type RuleEntry,
  type SkillEntry,
  type TalentRecord,
  type UnresolvedReference,
  type ValidationWarning,
} from "@dm-display/shared";
import type { Illustration } from "../storage/illustrations-scanner.ts";
import { warning } from "../storage/warnings.ts";
import type { Content } from "./content.ts";
import { validateNpcIds } from "./npc-refs.ts";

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

/** The warning for a Reference that does not resolve. */
const refWarning = (path: string, { type, id, kind }: UnresolvedReference) => {
  const ref = `${type}:${id}`;
  if (kind === "unknownType") return warning(path, "unknownRuleType", { ref });
  const code = type === "talents" ? "unknownTalent" : "unknownRule";
  return warning(path, code, { ref });
};

/** Each item's distinct References that do not resolve, on its file. */
async function refWarnings<T>(
  content: Content,
  items: readonly T[],
  textsOf: (item: T) => string[],
  fileOf: (item: T) => string | undefined,
): Promise<ValidationWarning[]> {
  const resolver = createReferenceResolver(await vocabulary(content));
  return items.flatMap((item) => {
    const path = fileOf(item);
    if (path === undefined) return [];
    return resolver.unresolved(textsOf(item)).map((r) => refWarning(path, r));
  });
}

export async function talentEntryWarnings(
  content: Content,
  talents: readonly TalentRecord[],
): Promise<ValidationWarning[]> {
  const { fileOf } = await content.talents();
  const texts = (t: TalentRecord) => markupTexts(talentTextFields(t));
  return refWarnings(content, talents, texts, fileOf);
}

export async function skillEntryWarnings(
  content: Content,
  skills: readonly SkillEntry[],
): Promise<ValidationWarning[]> {
  const { fileOf } = await content.skills();
  const texts = (s: SkillEntry) => markupTexts(skillTextFields(s));
  return refWarnings(content, skills, texts, fileOf);
}

/** States' or qualities'. */
export async function ruleEntryWarnings(
  content: Content,
  rules: readonly RuleEntry[],
): Promise<ValidationWarning[]> {
  const { fileOf } = await content.rules();
  const texts = (r: RuleEntry) => markupTexts(ruleTextFields(r));
  return refWarnings(content, rules, texts, fileOf);
}

/** NPCs' unknown References, then their unknown ids. */
export async function npcEntryWarnings(
  content: Content,
  npcs: readonly NpcRecord[],
): Promise<ValidationWarning[]> {
  const { fileOf } = await content.npcs();
  const texts = (n: NpcRecord) => markupTexts(npcTextFields(n));
  return [
    ...(await refWarnings(content, npcs, texts, fileOf)),
    ...validateNpcIds(npcs, await vocabulary(content), fileOf),
  ];
}

/** One Illustration's share of its catalog's warnings. */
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
