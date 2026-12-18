import type { OfficialSkill } from "../types.ts";
import { CORE_COMBAT_SKILLS } from "./core-combat.ts";
import { CORE_GENERAL_SKILLS } from "./core-general.ts";

/** Every Official Skill, in display order: one file per book and group. */
export const OFFICIAL_SKILLS: readonly OfficialSkill[] = [
  ...CORE_GENERAL_SKILLS,
  ...CORE_COMBAT_SKILLS,
];
