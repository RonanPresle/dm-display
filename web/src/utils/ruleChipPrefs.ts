import { z } from "zod";
import { readPref, writePref, type PrefStorage } from "./prefStorage";

export const RULE_CHIP_STORAGE_KEY = "dm-display:rules-chip:v1";

/** The blocks of the Rules drawer, in chip order. */
export const RULE_CHIPS = [
  "states",
  "qualities",
  "skills",
  "criticalInjuries",
] as const;
export type RuleChip = (typeof RULE_CHIPS)[number];

const DEFAULT_CHIP: RuleChip = "states";

const storedChipSchema = z.enum(RULE_CHIPS).catch(DEFAULT_CHIP);

export const parseStoredRuleChip = (raw: string | null): RuleChip =>
  storedChipSchema.parse(raw);

export const loadRuleChip = (storage?: Pick<PrefStorage, "getItem">) =>
  parseStoredRuleChip(readPref(RULE_CHIP_STORAGE_KEY, storage));

export const saveRuleChip = (
  chip: RuleChip,
  storage?: Pick<PrefStorage, "setItem">,
) => writePref(RULE_CHIP_STORAGE_KEY, chip, storage);
