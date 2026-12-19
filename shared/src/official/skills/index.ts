import type { OfficialSkill } from "../types.ts";
import { CORE_COMBAT_SKILLS } from "./core-combat.ts";
import { CORE_GENERAL_SKILLS } from "./core-general.ts";
import { EXPANDED_PLAYERS_GUIDE_SKILLS } from "./expanded-players-guide.ts";
import { REALMS_OF_TERRINOTH_SKILLS } from "./realms-of-terrinoth.ts";
import { SHADOW_OF_THE_BEANSTALK_SKILLS } from "./shadow-of-the-beanstalk.ts";
import { CORE_SOCIAL_KNOWLEDGE_MAGIC_SKILLS } from "./core-social-knowledge-magic.ts";

/** Every Official Skill, in display order: one file per book and group. */
export const OFFICIAL_SKILLS: readonly OfficialSkill[] = [
  ...CORE_GENERAL_SKILLS,
  ...CORE_COMBAT_SKILLS,
  ...CORE_SOCIAL_KNOWLEDGE_MAGIC_SKILLS,
  ...EXPANDED_PLAYERS_GUIDE_SKILLS,
  ...REALMS_OF_TERRINOTH_SKILLS,
  ...SHADOW_OF_THE_BEANSTALK_SKILLS,
];
