import type {
  NpcRecord,
  SkillEntry,
  TalentRecord,
  ValidationWarning,
} from "@dm-display/shared";
import { npcsDir } from "./layout.ts";
import { warning } from "./warnings.ts";

/** What an NPC's ids can refer to (ADR 0003). */
export type NpcVocabulary = {
  skills: readonly SkillEntry[];
  talents: readonly TalentRecord[];
  qualities: readonly { id: string }[];
};

/**
 * An unknown Skill, talent or quality id is a warning, as is a rank that does
 * not match the talent's `ranked`. The NPC still loads.
 */
export function validateNpcIds(
  npcs: readonly NpcRecord[],
  vocab: NpcVocabulary,
): ValidationWarning[] {
  const skills = new Set(vocab.skills.map((s) => s.id));
  const qualities = new Set(vocab.qualities.map((q) => q.id));
  const talents = new Map(vocab.talents.map((t) => [t.id, t]));
  return npcs.flatMap((npc) => {
    const path = `${npcsDir(npc.world)}/${npc.filename}`;
    const out: ValidationWarning[] = [];
    npc.skills.forEach(({ id }, i) => {
      if (!skills.has(id))
        out.push(
          warning(path, "unknownSkillId", { field: `skills.${i}.id`, id }),
        );
    });
    npc.talents.forEach(({ id, rank }, i) => {
      const talent = talents.get(id);
      const field = `talents.${i}`;
      if (!talent)
        out.push(
          warning(path, "unknownTalentId", { field: `${field}.id`, id }),
        );
      else if (talent.ranked && rank === undefined)
        out.push(
          warning(path, "talentRankMissing", { field: `${field}.rank`, id }),
        );
      else if (!talent.ranked && rank !== undefined)
        out.push(
          warning(path, "talentRankNotAllowed", { field: `${field}.rank`, id }),
        );
    });
    npc.weapons.forEach((w, i) => {
      const field = `weapons.${i}`;
      if (!skills.has(w.skill))
        out.push(
          warning(path, "unknownSkillId", {
            field: `${field}.skill`,
            id: w.skill,
          }),
        );
      w.qualities.forEach(({ id }, qi) => {
        if (!qualities.has(id))
          out.push(
            warning(path, "unknownQualityId", {
              field: `${field}.qualities.${qi}.id`,
              id,
            }),
          );
      });
    });
    return out;
  });
}
