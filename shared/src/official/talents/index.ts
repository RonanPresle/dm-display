import type { OfficialTalent } from "../types.ts";
import { CORE_TIER_1_TALENTS } from "./core-tier-1.ts";
import { CORE_TIER_2_TALENTS } from "./core-tier-2.ts";
import { CORE_TIER_3_TALENTS } from "./core-tier-3.ts";

/** Every Official talent, in display order: one file per book and tier. */
export const OFFICIAL_TALENTS: readonly OfficialTalent[] = [
  ...CORE_TIER_1_TALENTS,
  ...CORE_TIER_2_TALENTS,
  ...CORE_TIER_3_TALENTS,
];
