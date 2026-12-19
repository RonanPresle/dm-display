import type { OfficialRule } from "../types.ts";
import { CORE_QUALITIES } from "./core-qualities.ts";

/** Official item qualities, by book. */
export const OFFICIAL_QUALITIES: readonly OfficialRule[] = [...CORE_QUALITIES];
