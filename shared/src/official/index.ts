import { OFFICIAL_SKILLS } from "./skills/index.ts";

export * from "./books.ts";
export * from "./types.ts";
export { OFFICIAL_SKILLS };

/**
 * Every kind of Official content, by Rule markup type. Later kinds (talents,
 * states, qualities, critical injuries) join here; the integrity test walks
 * this object.
 */
export const OFFICIAL_CONTENT = {
  skills: OFFICIAL_SKILLS,
} as const;
