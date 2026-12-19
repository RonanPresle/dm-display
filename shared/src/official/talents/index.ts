import type { OfficialTalent } from "../types.ts";
import { CORE_TIER_1_TALENTS } from "./core-tier-1.ts";
import { CORE_TIER_2_TALENTS } from "./core-tier-2.ts";
import { CORE_TIER_3_TALENTS } from "./core-tier-3.ts";
import { CORE_TIER_4_TALENTS } from "./core-tier-4.ts";
import { CORE_TIER_5_TALENTS } from "./core-tier-5.ts";
import { CORE_ADVERSARY_TALENTS } from "./core-adversary.ts";
import { EXPANDED_PLAYERS_GUIDE_TIER_1_2_TALENTS } from "./expanded-players-guide-tier-1-2.ts";
import { EXPANDED_PLAYERS_GUIDE_TIER_3_TALENTS } from "./expanded-players-guide-tier-3.ts";
import { EXPANDED_PLAYERS_GUIDE_TIER_4_5_TALENTS } from "./expanded-players-guide-tier-4-5.ts";
import { TERRINOTH_TIER_1_TALENTS } from "./terrinoth-tier-1.ts";
import { TERRINOTH_TIER_2_TALENTS } from "./terrinoth-tier-2.ts";
import { TERRINOTH_TIER_3_TALENTS } from "./terrinoth-tier-3.ts";
import { TERRINOTH_TIER_4_5_TALENTS } from "./terrinoth-tier-4-5.ts";
import { SHADOW_OF_THE_BEANSTALK_TIER_1_TALENTS } from "./shadow-of-the-beanstalk-tier-1.ts";
import { SHADOW_OF_THE_BEANSTALK_TIER_2_TALENTS } from "./shadow-of-the-beanstalk-tier-2.ts";
import { SHADOW_OF_THE_BEANSTALK_TIER_3_TALENTS } from "./shadow-of-the-beanstalk-tier-3.ts";
import { SHADOW_OF_THE_BEANSTALK_TIER_4_5_TALENTS } from "./shadow-of-the-beanstalk-tier-4-5.ts";

/** Every Official talent, in display order: one file per book and tier. */
export const OFFICIAL_TALENTS: readonly OfficialTalent[] = [
  ...CORE_TIER_1_TALENTS,
  ...CORE_TIER_2_TALENTS,
  ...CORE_TIER_3_TALENTS,
  ...CORE_TIER_4_TALENTS,
  ...CORE_TIER_5_TALENTS,
  ...CORE_ADVERSARY_TALENTS,
  ...EXPANDED_PLAYERS_GUIDE_TIER_1_2_TALENTS,
  ...EXPANDED_PLAYERS_GUIDE_TIER_3_TALENTS,
  ...EXPANDED_PLAYERS_GUIDE_TIER_4_5_TALENTS,
  ...TERRINOTH_TIER_1_TALENTS,
  ...TERRINOTH_TIER_2_TALENTS,
  ...TERRINOTH_TIER_3_TALENTS,
  ...TERRINOTH_TIER_4_5_TALENTS,
  ...SHADOW_OF_THE_BEANSTALK_TIER_1_TALENTS,
  ...SHADOW_OF_THE_BEANSTALK_TIER_2_TALENTS,
  ...SHADOW_OF_THE_BEANSTALK_TIER_3_TALENTS,
  ...SHADOW_OF_THE_BEANSTALK_TIER_4_5_TALENTS,
];
