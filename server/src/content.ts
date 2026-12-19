import { join } from "node:path";
import {
  OFFICIAL_CRITICAL_INJURIES,
  OFFICIAL_RULES,
  OFFICIAL_SKILLS,
  OFFICIAL_TALENTS,
  type CriticalInjury,
  type NpcRecord,
  type RuleEntry,
  type SkillEntry,
  type TalentRecord,
  type ValidationWarning,
} from "@dm-display/shared";
import { cmp } from "./dir-entries.ts";
import { listWorlds, npcsDir, WORLDS } from "./layout.ts";
import { scanRulesDir } from "./rules-scanner.ts";
import { scanWorldNpcs } from "./scanner.ts";
import { readCustomSkills } from "./skills-scanner.ts";
import { scanCustomTalents } from "./talents-scanner.ts";

/**
 * What one getter read: its items, the warnings of the files behind them,
 * and the file each item comes from, relative to DATA_DIR.
 */
export type Part<T, File = string> = {
  items: T[];
  warnings: ValidationWarning[];
  fileOf: (item: T) => File;
};

/** Official items, then Custom ones (ADR 0005): an Official item has no file. */
export type MergedPart<T> = Part<T, string | undefined>;

/** The Rules by markup type, plus the Official Critical Injury table. */
export type RulesPart = MergedPart<RuleEntry> & {
  states: RuleEntry[];
  qualities: RuleEntry[];
  criticalInjuries: CriticalInjury[];
};

/**
 * DATA_DIR's content, read for one request. Each getter reads its files on
 * first call and keeps the result for the next ones; nothing is kept across
 * requests, so a file the GM edits shows on the next request.
 */
export type Content = {
  skills(): Promise<MergedPart<SkillEntry>>;
  rules(): Promise<RulesPart>;
  talents(): Promise<MergedPart<TalentRecord>>;
  /** Every World's NPCs; the warnings are those of the NPC files only. */
  npcs(): Promise<Part<NpcRecord>>;
};

/** `read`, called at most once. */
function once<T>(read: () => Promise<T>): () => Promise<T> {
  let result: Promise<T> | undefined;
  return () => (result ??= read());
}

/** `fileOf` over the Custom items of `files`: any other item has no file. */
const fileOfIn =
  <T>(files: ReadonlyMap<T, string>) =>
  (item: T) =>
    files.get(item);

const byTier = (a: TalentRecord, b: TalentRecord) =>
  a.tier - b.tier || cmp(a.id, b.id);

async function readSkills(dataDir: string): Promise<MergedPart<SkillEntry>> {
  const custom = await readCustomSkills(dataDir);
  const files = new Map(custom.entries.map((e) => [e.value, e.path]));
  return {
    items: [...OFFICIAL_SKILLS, ...files.keys()],
    warnings: custom.warnings,
    fileOf: fileOfIn(files),
  };
}

async function readRules(dataDir: string): Promise<RulesPart> {
  const custom = await scanRulesDir(dataDir);
  const files = new Map(
    [...custom.states, ...custom.qualities].map((e) => [e.value, e.path]),
  );
  const states = [
    ...OFFICIAL_RULES.states,
    ...custom.states.map((e) => e.value),
  ];
  const qualities = [
    ...OFFICIAL_RULES.qualities,
    ...custom.qualities.map((e) => e.value),
  ];
  return {
    items: [...states, ...qualities],
    states,
    qualities,
    criticalInjuries: [...OFFICIAL_CRITICAL_INJURIES],
    warnings: custom.warnings,
    fileOf: fileOfIn(files),
  };
}

async function readTalents(dataDir: string): Promise<MergedPart<TalentRecord>> {
  const custom = await scanCustomTalents(dataDir);
  const files = new Map(
    custom.entries.map((e): [TalentRecord, string] => [
      { ...e.value, isCustom: true },
      e.path,
    ]),
  );
  const official = OFFICIAL_TALENTS.map((t) => ({ ...t, isCustom: false }));
  return {
    items: [...official, ...files.keys()].sort(byTier),
    warnings: custom.warnings,
    fileOf: fileOfIn(files),
  };
}

/** The content of the DATA_DIR at `dataDir`, a real path checked by `openDataDir`. */
export function openContent(dataDir: string): Content {
  const listed = once(() => listWorlds(dataDir));
  return {
    skills: once(() => readSkills(dataDir)),
    rules: once(() => readRules(dataDir)),
    talents: once(() => readTalents(dataDir)),
    npcs: once(async () => {
      const { names } = await listed();
      const read = await Promise.all(
        names.map((n) => scanWorldNpcs(join(dataDir, WORLDS, n), n)),
      );
      return {
        items: read.flatMap((w) => w.npcs),
        warnings: read.flatMap((w) => w.warnings),
        fileOf: (n) => `${npcsDir(n.world)}/${n.filename}`,
      };
    }),
  };
}
