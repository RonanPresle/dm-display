import { join } from "node:path";
import {
  OFFICIAL_CRITICAL_INJURIES,
  type CriticalInjury,
  type MusicTrack,
  type NpcRecord,
  type RuleEntry,
  type SkillEntry,
  type TalentRecord,
  type TranslationReport,
  type ValidationWarning,
  type WorldSummary,
} from "@dm-display/shared";
import { cmp } from "../storage/dir-entries.ts";
import {
  readIllustrations,
  type Illustration,
} from "../storage/illustrations-scanner.ts";
import {
  COMMON_SCOPE,
  illustrationsCatalog,
  listWorlds,
  MUSIC_FILE,
  npcsDir,
  RULES_DIR,
  scopeOf,
  scopePath,
  WORLDS,
} from "../storage/layout.ts";
import { readMusic } from "../storage/music-scanner.ts";
import { readRuleFiles } from "../storage/rules-files.ts";
import { scanWorldNpcs } from "../storage/scanner.ts";
import {
  mergeOfficial,
  readMerged,
  RULE_CATALOGS,
  SKILL_CATALOG,
  TALENT_CATALOG,
  type MergedPart,
} from "./custom-catalog.ts";
import { readTranslations } from "./translation-coverage.ts";
import { hasScenarioFile } from "../storage/worlds-scanner.ts";

/**
 * What one getter read: its items, the warnings of the files behind them,
 * and the file each item comes from, relative to DATA_DIR.
 */
export type Part<T, File = string> = {
  items: T[];
  warnings: ValidationWarning[];
  fileOf: (item: T) => File;
};

/** A part whose items are entries, each with the ETag of what is stored. */
export type EntryPart<T, File = string> = Part<T, File> & {
  etagOf: (item: T) => string | undefined;
};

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
  /** Each World's folder; the warnings are those of `worlds/`. */
  worlds(): Promise<Part<WorldSummary>>;
  skills(): Promise<MergedPart<SkillEntry>>;
  rules(): Promise<RulesPart>;
  talents(): Promise<MergedPart<TalentRecord>>;
  /** Every World's NPCs; the warnings are those of the NPC files only. */
  npcs(): Promise<EntryPart<NpcRecord>>;
  /** Common's tracks, then each World's; the warnings are those of `music.json`. */
  music(): Promise<Part<MusicTrack>>;
  /**
   * Common's Illustrations, then each World's; the file is the catalog. The
   * warnings are those of the catalogs only.
   */
  illustrations(): Promise<
    EntryPart<Illustration> & {
      /** Those with no usable image, which no list shows. */
      dropped: Map<Illustration, ValidationWarning>;
    }
  >;
  /**
   * The Translation coverage of the Custom free text. Items that fail
   * validation are left out; the warnings of the files read come with it.
   */
  translations(): Promise<{
    report: TranslationReport;
    warnings: ValidationWarning[];
  }>;
};

/** `read`, called at most once. */
function once<T>(read: () => Promise<T>): () => Promise<T> {
  let result: Promise<T> | undefined;
  return () => (result ??= read());
}

/** A lookup in `known`, else nothing. */
const lookup =
  <T>(known: ReadonlyMap<T, string>) =>
  (item: T) =>
    known.get(item);

const byTier = (a: TalentRecord, b: TalentRecord) =>
  a.tier - b.tier || cmp(a.id, b.id);

const sameItem = <T>(item: T) => item;

/** The fixed rule files, whose folder has warnings of its own. */
async function readRules(dataDir: string): Promise<RulesPart> {
  const files = await readRuleFiles(dataDir);
  const merged = (stem: "states" | "qualities") => {
    const block = files.find((f) => f.block?.stem === stem)?.block;
    const file = { entries: block?.entries ?? [], warnings: [] };
    const path = block?.path ?? RULES_DIR;
    return mergeOfficial(RULE_CATALOGS[stem], path, file, sameItem);
  };
  const states = merged("states");
  const qualities = merged("qualities");
  const parts = { states, qualities };
  return {
    items: [...states.items, ...qualities.items],
    states: states.items,
    qualities: qualities.items,
    criticalInjuries: [...OFFICIAL_CRITICAL_INJURIES],
    warnings: files.flatMap(({ warnings, block }) => [
      ...warnings,
      ...(block ? parts[block.stem].warnings : []),
    ]),
    fileOf: (rule) => states.fileOf(rule) ?? qualities.fileOf(rule),
    etagOf: (rule) => states.etagOf(rule) ?? qualities.etagOf(rule),
  };
}

async function readTalents(dataDir: string): Promise<MergedPart<TalentRecord>> {
  const talents = await readMerged(dataDir, TALENT_CATALOG, (t, isCustom) => ({
    ...t,
    isCustom,
  }));
  return { ...talents, items: talents.items.sort(byTier) };
}

/** The content of the DATA_DIR at `dataDir`, a real path checked by `openDataDir`. */
export function openContent(dataDir: string): Content {
  const listed = once(() => listWorlds(dataDir));
  const scopes = once(async () => [
    COMMON_SCOPE,
    ...(await listed()).names.map(scopeOf),
  ]);
  const content: Content = {
    worlds: once(async () => {
      const { names, warnings } = await listed();
      const items = await Promise.all(
        names.map(async (name) => ({
          name,
          hasScenario: await hasScenarioFile(join(dataDir, WORLDS, name)),
        })),
      );
      return { items, warnings, fileOf: (w) => `${WORLDS}/${w.name}` };
    }),
    skills: once(() => readMerged(dataDir, SKILL_CATALOG, sameItem)),
    rules: once(() => readRules(dataDir)),
    talents: once(() => readTalents(dataDir)),
    npcs: once(async () => {
      const { names } = await listed();
      const read = await Promise.all(
        names.map((n) => scanWorldNpcs(dataDir, n)),
      );
      return {
        items: read.flatMap((w) => w.npcs),
        warnings: read.flatMap((w) => w.warnings),
        fileOf: (n) => `${npcsDir(n.world)}/${n.filename}`,
        etagOf: lookup(new Map(read.flatMap((w) => [...w.etags]))),
      };
    }),
    music: once(async () => {
      const read = await Promise.all(
        (await scopes()).map((s) => readMusic(dataDir, s)),
      );
      return {
        items: read.flatMap((s) => s.tracks),
        warnings: read.flatMap((s) => s.warnings),
        fileOf: (t) => scopePath(scopeOf(t.world), MUSIC_FILE),
      };
    }),
    illustrations: once(async () => {
      const read = await readIllustrations(dataDir, await scopes());
      return {
        items: read.illustrations,
        dropped: read.dropped,
        warnings: read.warnings,
        fileOf: (i) => illustrationsCatalog(i.world),
        etagOf: lookup(read.etags),
      };
    }),
    translations: once(() => readTranslations(content)),
  };
  return content;
}
