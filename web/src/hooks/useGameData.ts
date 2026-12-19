import type { ValidationWarning } from "@dm-display/shared";
import { useMemo } from "react";
import { loadErrorText, type Catalog, type LoadError } from "../i18n/catalog";
import type { Fetch, LoadOutcome } from "../utils/apiResponse";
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

/** A load that `refreshAll` runs with the others, such as the Scenario's. */
export type Refresh = () => Promise<LoadOutcome>;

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

export type GameData = {
  worlds: ReturnType<typeof useWorlds>;
  rules: ReturnType<typeof useRules>;
  talents: ReturnType<typeof useTalents>;
  npcs: ReturnType<typeof useNpcs>;
  music: ReturnType<typeof useMusic>;
  translations: ReturnType<typeof useTranslations>;
  skills: ReturnType<typeof useSkills>;
  illustrations: ReturnType<typeof useIllustrations>;
  /** What References resolve against: the loaded Rules, Skills and talents. */
  ruleLookup: RuleLookup;
  errors: ResourceErrors;
  /** Every resource's warnings, for the warnings drawer. */
  warnings: ValidationWarning[];
  /** True while any load or refresh runs. */
  isLoading: boolean;
  /**
   * Reloads every resource and the `extra` loads; resolves to the Toast text,
   * or null when a newer refresh superseded this one.
   */
  refreshAll: (...extra: Refresh[]) => Promise<string | null>;
};

/**
 * The game data of DATA_DIR the GM screen shows: every `/api/*` resource,
 * loaded on mount and on `refreshAll`, with the texts of their errors in
 * the Language of `tx`. `fetchFn` is injected for tests and defaults to the
 * browser's `fetch`.
 */
export function useGameData(
  tx: Catalog,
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
  const refreshAll = async (...extra: Refresh[]) =>
    refreshMessage(
      tx,
      await Promise.all([
        ...loads.map((r) => r.refresh()),
        ...extra.map((load) => load()),
      ]),
    );
  return {
    refreshAll,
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
    warnings: resources.flatMap((r) => r.warnings),
    isLoading: loads.some((r) => r.isLoading),
  };
}
