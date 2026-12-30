import {
  markupTexts,
  npcTextFields,
  ruleTextFields,
  skillTextFields,
  talentTextFields,
  type FreeTextField,
  type NpcText,
} from "./free-text-fields.ts";
import type { Npc } from "./npc-schema.ts";
import { npcStem, type RuleMarkupType } from "./references.ts";
import { extractRuleRefs } from "./remark-references.ts";
import type { RuleEntry } from "./rule-schema.ts";
import type { SkillEntry } from "./skill-schema.ts";
import type { Talent } from "./talent-schema.ts";

type UsageNpc = Omit<NpcText, "talents" | "weapons"> & {
  id: string;
  world: string;
  filename: string;
  skills: readonly Pick<Npc["skills"][number], "id">[];
  talents: readonly Pick<Npc["talents"][number], "id" | "note">[];
  weapons: readonly (Pick<Npc["weapons"][number], "name" | "skill"> & {
    qualities: readonly { id: string }[];
  })[];
};

/** Everything that can use or cite an entry, as plain data. */
export type UsageData = {
  npcs: readonly UsageNpc[];
  combatants: readonly { npcId: string; conditions: readonly string[] }[];
  talents: readonly Pick<Talent, "id" | "name" | "description">[];
  states: readonly RuleEntry[];
  qualities: readonly RuleEntry[];
  skills: readonly SkillEntry[];
  scenarios: readonly { world: string; markdown: string }[];
};

/** The entry counted, named after its Reference type. */
export type UsageTarget =
  | { type: RuleMarkupType | "talents" | "illustrations"; id: string }
  | { type: "npcs"; npc: Pick<UsageNpc, "id" | "world" | "filename"> };

export type EntryUsage = {
  /**
   * `npcs`: NPCs naming the entry in their talents or Skills. `weapons`:
   * weapons naming it as Skill or quality. `combatants`: Combatants of the
   * NPC, or with the state among their Conditions.
   */
  uses: { npcs: number; weapons: number; combatants: number };
  /** References that will lead nowhere, by where they are written. */
  links: { talents: number; rules: number; npcs: number; scenarios: number };
};

/** Every link, wherever it is written. */
export const totalLinks = ({
  talents,
  rules,
  npcs,
  scenarios,
}: EntryUsage["links"]): number => talents + rules + npcs + scenarios;

const count = <T>(items: readonly T[], test: (item: T) => boolean) =>
  items.filter(test).length;

function countUses(
  target: UsageTarget,
  { npcs, combatants }: UsageData,
): EntryUsage["uses"] {
  const uses = { npcs: 0, weapons: 0, combatants: 0 };
  const weapons = npcs.flatMap((n) => n.weapons);
  switch (target.type) {
    case "talents":
    case "skills": {
      const { type, id } = target;
      uses.npcs = count(npcs, (n) => n[type].some((x) => x.id === id));
      if (type === "skills")
        uses.weapons = count(weapons, (w) => w.skill === id);
      break;
    }
    case "qualities":
      uses.weapons = count(weapons, (w) =>
        w.qualities.some((q) => q.id === target.id),
      );
      break;
    case "states":
      uses.combatants = count(combatants, (c) =>
        c.conditions.includes(target.id),
      );
      break;
    case "npcs":
      uses.combatants = count(combatants, (c) => c.npcId === target.npc.id);
      break;
  }
  return uses;
}

function countLinks(target: UsageTarget, data: UsageData): EntryUsage["links"] {
  const id = target.type === "npcs" ? npcStem(target.npc) : target.id;
  const inTexts = (texts: readonly string[]) =>
    count(
      texts.flatMap(extractRuleRefs),
      (r) => r.type === target.type && r.id === id,
    );
  // Only a Scenario resolves `npcs`, within its World, and `illustrations`.
  if (target.type === "npcs" || target.type === "illustrations") {
    const scenarios = data.scenarios.filter(
      (s) => target.type !== "npcs" || s.world === target.npc.world,
    );
    return {
      talents: 0,
      rules: 0,
      npcs: 0,
      scenarios: inTexts(scenarios.map((s) => s.markdown)),
    };
  }
  // The entry's own text goes with it, so its self-references don't count.
  const inOthers = <T extends { id: string }>(
    type: UsageTarget["type"],
    entries: readonly T[],
    fields: (entry: T) => FreeTextField[],
  ) =>
    inTexts(
      entries
        .filter((e) => type !== target.type || e.id !== target.id)
        .flatMap((e) => markupTexts(fields(e))),
    );
  return {
    talents: inOthers("talents", data.talents, talentTextFields),
    rules:
      inOthers("states", data.states, ruleTextFields) +
      inOthers("qualities", data.qualities, ruleTextFields) +
      inOthers("skills", data.skills, skillTextFields),
    npcs: inTexts(data.npcs.flatMap((n) => markupTexts(npcTextFields(n)))),
    scenarios: inTexts(data.scenarios.map((s) => s.markdown)),
  };
}

/** The uses (structured ids) and links (References) of one entry. */
export const countEntryUsage = (
  target: UsageTarget,
  data: UsageData,
): EntryUsage => ({
  uses: countUses(target, data),
  links: countLinks(target, data),
});
