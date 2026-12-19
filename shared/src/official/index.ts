import { OFFICIAL_QUALITIES, OFFICIAL_STATES } from "./rules/index.ts";
import { OFFICIAL_SKILLS } from "./skills/index.ts";
import { OFFICIAL_TALENTS } from "./talents/index.ts";

export * from "./books.ts";
export * from "./types.ts";
export { OFFICIAL_SKILLS, OFFICIAL_TALENTS };
export * from "./rules/index.ts";

/**
 * Every kind of Official content that has a Rule markup type (Skills, states,
 * talents, qualities). The integrity test walks this object; the critical
 * injury table has its own test file.
 */
export const OFFICIAL_CONTENT = {
  skills: OFFICIAL_SKILLS,
  states: OFFICIAL_STATES,
  talents: OFFICIAL_TALENTS,
  qualities: OFFICIAL_QUALITIES,
} as const;
