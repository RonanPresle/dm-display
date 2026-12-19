import type { OfficialRule } from "../types.ts";
import { OFFICIAL_CRITICAL_INJURIES } from "./core-critical-injuries.ts";
import { OFFICIAL_QUALITIES } from "./qualities.ts";
import { OFFICIAL_STATES } from "./states.ts";

export { OFFICIAL_CRITICAL_INJURIES, OFFICIAL_QUALITIES, OFFICIAL_STATES };

/** The Official Rules the `common/rules/` files are merged with, by file. */
export const OFFICIAL_RULES: {
  readonly states: readonly OfficialRule[];
  readonly qualities: readonly OfficialRule[];
} = { states: OFFICIAL_STATES, qualities: OFFICIAL_QUALITIES };
