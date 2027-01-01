import type { ValidationWarning } from "@dm-display/shared";
import { useCallback, useMemo } from "react";
import { loadErrorText, type Catalog, type LoadError } from "../i18n/catalog";
import type { Fetch, LoadOutcome } from "../utils/apiResponse";
import { ALL_WORLDS } from "../utils/pages";
import { createRuleLookup, type RuleLookup } from "../utils/ruleLookup";
import {
  useIllustrations,
  useMusic,
  useNpcs,
  useRules,
  useSkills,
  useTalents,
  useTranslations,
  useWorlds,
} from "./resources";
import { useScenario, type ScenarioResource } from "./useScenario";

/** The refresh Toast; none when a newer refresh superseded this one. */
function refreshMessage(tx: Catalog, outcomes: LoadOutcome[]) {
  if (outcomes.includes("superseded")) return null;
  return outcomes.every((o) => o === "ok")
    ? tx.refresh.done
    : tx.refresh.failed;
}

/**
 * Each resource's load error in the Language, where it shows: inside the
 * Pages and drawers that use it, or in the music bar. The Worlds' own error
 * is the DATA_DIR banner's (`worlds.error`).
 */
export type ResourceErrors = Record<
  "rules" | "talents" | "npcs" | "illustrations" | "translations" | "music",
  string | null
>;

/** What a write may change, named as its API path. */
export type Written =
  | "talents"
  | "states"
  | "qualities"
  | "skills"
  | "npcs"
  | "illustrations"
  | "music"
  | "scenario";

type Refreshable =
  | "rules"
  | "talents"
  | "npcs"
  | "music"
  | "translations"
  | "skills"
  | "illustrations"
  | "scenario";

// NPCs and talents warn about the Rules they cite.
const CITERS_OF_RULES = ["talents", "npcs", "translations"] as const;

/**
 * What a write of each kind makes stale: the lists that hold the entry, and
 * those whose warnings or Translations name it. The server works these out
 * (`views.ts`, `translation-coverage.ts` in `server/src/domain/`).
 */
const STALE_AFTER: Record<Written, readonly Refreshable[]> = {
  // An NPC's talent ranks are checked against `ranked`.
  talents: ["talents", "npcs", "translations"],
  states: ["rules", ...CITERS_OF_RULES],
  qualities: ["rules", ...CITERS_OF_RULES],
  skills: ["skills", ...CITERS_OF_RULES],
  // A Scenario warns about the NPCs and Illustrations it cannot resolve.
  npcs: ["npcs", "scenario", "translations"],
  illustrations: ["illustrations", "scenario", "translations"],
  music: ["music"],
  scenario: ["scenario"],
};

export type GameData = {
  worlds: ReturnType<typeof useWorlds>;
  rules: ReturnType<typeof useRules>;
  talents: ReturnType<typeof useTalents>;
  npcs: ReturnType<typeof useNpcs>;
  music: ReturnType<typeof useMusic>;
  translations: ReturnType<typeof useTranslations>;
  skills: ReturnType<typeof useSkills>;
  illustrations: ReturnType<typeof useIllustrations>;
  /** The selected World, or All worlds when DATA_DIR has no such World. */
  activeWorld: string;
  /** The Scenario of `activeWorld`; its errors show inside the Scenario Page. */
  scenario: ScenarioResource;
  /** What References resolve against: the loaded Rules, Skills and talents. */
  ruleLookup: RuleLookup;
  errors: ResourceErrors;
  /**
   * Every resource's warnings and the Scenario's unresolved References, for
   * the warnings drawer.
   */
  warnings: ValidationWarning[];
  /** True while any load or refresh runs. */
  isLoading: boolean;
  /**
   * Reloads every resource and the Scenario; resolves to the Toast text, or
   * null when a newer refresh superseded this one.
   */
  refreshAll: () => Promise<string | null>;
  /** Reloads what a write of `kind` makes stale, warnings elsewhere included. */
  refreshAfter: (kind: Written) => Promise<void>;
};

/**
 * The game data of DATA_DIR the GM screen shows: every `/api/*` resource
 * and the Scenario of `selectedWorld`, loaded on mount and on `refreshAll`,
 * with the texts of their errors in the Language of `tx`. `fetchFn` is
 * injected for tests and defaults to the browser's `fetch`.
 */
export function useGameData(
  tx: Catalog,
  selectedWorld: string,
  fetchFn: Fetch = globalThis.fetch,
): GameData {
  const worlds = useWorlds(fetchFn);
  const rules = useRules(fetchFn);
  const talents = useTalents(fetchFn);
  const npcs = useNpcs(fetchFn);
  const music = useMusic(fetchFn);
  const translations = useTranslations(fetchFn);
  const skills = useSkills(fetchFn);
  const illustrations = useIllustrations(fetchFn);
  const known = worlds.worlds.some((w) => w.name === selectedWorld);
  const activeWorld = known ? selectedWorld : ALL_WORLDS;
  const scenario = useScenario(activeWorld, fetchFn);
  const resources = [
    worlds,
    rules,
    talents,
    npcs,
    music,
    skills,
    illustrations,
  ];
  // Loads and refreshes with the others; it has no warnings of its own.
  const loads = [...resources, translations];
  // `rules` is a new object each render; its lists only change on a load.
  const { states, qualities } = rules;
  const ruleLookup = useMemo(
    () =>
      createRuleLookup({
        states,
        qualities,
        skills: skills.skills,
        talents: talents.talents,
      }),
    [states, qualities, skills.skills, talents.talents],
  );
  const text = (error: LoadError | null) => error && loadErrorText(tx, error);
  // A DATA_DIR error already shows in the one banner, so no other load error.
  const loadError = (r: { error: LoadError | null }) =>
    worlds.error ? null : text(r.error);
  const errors: ResourceErrors = {
    rules: loadError(rules),
    talents: loadError(talents),
    npcs: loadError(npcs),
    illustrations: loadError(illustrations),
    translations: loadError(translations),
    music: text(music.error),
  };
  const refreshAll = async () =>
    refreshMessage(
      tx,
      await Promise.all([...loads, scenario].map((r) => r.refresh())),
    );
  const refreshers = useMemo(
    () => ({
      rules: rules.refresh,
      talents: talents.refresh,
      npcs: npcs.refresh,
      music: music.refresh,
      translations: translations.refresh,
      skills: skills.refresh,
      illustrations: illustrations.refresh,
      scenario: scenario.refresh,
    }),
    [
      rules.refresh,
      talents.refresh,
      npcs.refresh,
      music.refresh,
      translations.refresh,
      skills.refresh,
      illustrations.refresh,
      scenario.refresh,
    ],
  );
  const refreshAfter = useCallback(
    async (kind: Written) => {
      await Promise.all(STALE_AFTER[kind].map((name) => refreshers[name]()));
    },
    [refreshers],
  );
  return {
    refreshAll,
    refreshAfter,
    ruleLookup,
    errors,
    worlds,
    rules,
    talents,
    npcs,
    music,
    translations,
    skills,
    illustrations,
    activeWorld,
    scenario,
    warnings: [
      ...resources.flatMap((r) => r.warnings),
      ...(scenario.state.kind === "ok" ? scenario.state.warnings : []),
    ],
    isLoading: loads.some((r) => r.isLoading),
  };
}
