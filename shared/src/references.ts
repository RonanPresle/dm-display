import { extractRuleRefs } from "./remark-references.ts";
import type { RuleEntry } from "./rule-schema.ts";
import type { SkillEntry } from "./skill-schema.ts";

/** The markup types that name a Rule kind; the set is fixed (#189, #445). */
export const RULE_MARKUP_TYPES = ["states", "qualities", "skills"] as const;
export type RuleMarkupType = (typeof RULE_MARKUP_TYPES)[number];

type Identified = { id: string };
/** An NPC as its World and file name, what `[[npcs:<stem>]]` resolves by. */
type NpcFile = { world: string; filename: string };

/**
 * What References resolve against, generic over the talent (`T`), NPC (`N`)
 * and Illustration (`I`) shapes. `npcs` holds every NPC and the Scenario's
 * World; `illustrations` every Illustration of every scope. Without them,
 * `npcs` and `illustrations` are unknown types.
 */
export type ReferenceSources<
  T extends Identified,
  N extends NpcFile,
  I extends Identified,
> = {
  states: readonly RuleEntry[];
  qualities: readonly RuleEntry[];
  skills: readonly SkillEntry[];
  talents: readonly T[];
  npcs?: { world: string; all: readonly N[] };
  illustrations?: readonly I[];
};

export type Resolution<T, N = never, I = never> =
  | {
      kind: "rule";
      ruleType: RuleMarkupType;
      entry: RuleEntry;
      /** The Skill itself, for a `skills` Reference. */
      skill?: SkillEntry;
    }
  | { kind: "talent"; talent: T }
  | { kind: "npc"; npc: N }
  | { kind: "illustration"; illustration: I }
  | { kind: "unresolved" }
  | { kind: "unknownType" };

/** A Reference that does not resolve: an unknown id, or an unknown type. */
export type UnresolvedReference = {
  type: string;
  id: string;
  kind: "unresolved" | "unknownType";
};

/** The distinct References of `texts`, in order of first mention. */
const distinctRefs = (texts: string | readonly string[]) => {
  const refs = new Map<string, { type: string; id: string }>();
  for (const text of typeof texts === "string" ? [texts] : texts)
    for (const { type, id } of extractRuleRefs(text))
      if (!refs.has(`${type}:${id}`)) refs.set(`${type}:${id}`, { type, id });
  return [...refs.values()];
};

const byId = <I extends Identified>(items: readonly I[]) =>
  new Map(items.map((item) => [item.id, item]));

/** A Skill read as a Rule entry: a Custom Skill may have no description. */
const skillEntry = ({ id, name, description, source }: SkillEntry) => {
  const entry: RuleEntry = { id, name, description: description ?? "" };
  if (source !== undefined) entry.source = source;
  return entry;
};

/** The file name of an NPC without `.json`, in lowercase like markup ids. */
export const npcStem = ({ filename }: Pick<NpcFile, "filename">) =>
  filename.replace(/\.json$/i, "").toLowerCase();

/** The ids used by more than one item, each once. */
export function duplicateIds(items: readonly Identified[]): Set<string> {
  const seen = new Set<string>();
  const twice = new Set<string>();
  for (const { id } of items) (seen.has(id) ? twice : seen).add(id);
  return twice;
}

/** The items by id, without the ids used more than once (ADR 0004). */
const resolvable = <I extends Identified>(items: readonly I[]) => {
  const twice = duplicateIds(items);
  return byId(items.filter((item) => !twice.has(item.id)));
};

const UNRESOLVED: { kind: "unresolved" } = { kind: "unresolved" };

/**
 * Resolves the References of game text (`[[<type>:<id>]]`) against the
 * Rules, talents and, when given, NPCs and Illustrations.
 */
export function createReferenceResolver<
  T extends Identified,
  N extends NpcFile = never,
  I extends Identified = never,
>(sources: ReferenceSources<T, N, I>) {
  type R = Resolution<T, N, I>;
  const rules = {
    states: byId(sources.states),
    qualities: byId(sources.qualities),
    skills: byId(sources.skills),
  };
  const talents = byId(sources.talents);
  const npcs = sources.npcs && npcsOf(sources.npcs);
  const illustrations =
    sources.illustrations && resolvable(sources.illustrations);
  const found = <V>(value: V | undefined, hit: (v: V) => R): R =>
    value === undefined ? UNRESOLVED : hit(value);

  const resolveRule = (type: RuleMarkupType, id: string): R =>
    type === "skills"
      ? found(rules.skills.get(id), (skill) => ({
          kind: "rule",
          ruleType: type,
          entry: skillEntry(skill),
          skill,
        }))
      : found(rules[type].get(id), (entry) => ({
          kind: "rule",
          ruleType: type,
          entry,
        }));

  const resolve = (rawType: string, rawId: string): R => {
    const type = rawType.toLowerCase();
    const id = rawId.toLowerCase();
    if (isRuleType(type)) return resolveRule(type, id);
    if (type === "talents")
      return found(talents.get(id), (talent) => ({ kind: "talent", talent }));
    if (type === "npcs" && npcs)
      return found(npcs.get(id), (npc) => ({ kind: "npc", npc }));
    if (type === "illustrations" && illustrations)
      return found(illustrations.get(id), (illustration) => ({
        kind: "illustration",
        illustration,
      }));
    return { kind: "unknownType" };
  };

  function cited(text: string, type: "npcs"): N[];
  function cited(text: string, type: "illustrations"): I[];
  /** What `text` cites of `type`, resolvable only, in order of first mention. */
  function cited(text: string, type: "npcs" | "illustrations"): (N | I)[] {
    return distinctRefs(text).flatMap((ref): (N | I)[] => {
      if (ref.type !== type) return [];
      const r = resolve(ref.type, ref.id);
      if (r.kind === "npc") return [r.npc];
      if (r.kind === "illustration") return [r.illustration];
      return [];
    });
  }

  /** The distinct References of `texts` that do not resolve. */
  const unresolved = (
    texts: string | readonly string[],
  ): UnresolvedReference[] =>
    distinctRefs(texts).flatMap(({ type, id }) => {
      const { kind } = resolve(type, id);
      return kind === "unresolved" || kind === "unknownType"
        ? [{ type, id, kind }]
        : [];
    });

  return { resolve, cited, unresolved };
}

/** The NPCs of `world` by stem. */
const npcsOf = <N extends NpcFile>({
  world,
  all,
}: {
  world: string;
  all: readonly N[];
}) => new Map(all.filter((n) => n.world === world).map((n) => [npcStem(n), n]));

const isRuleType = (type: string): type is RuleMarkupType =>
  RULE_MARKUP_TYPES.some((t) => t === type);
