import type { ApiScenarioResponse } from "@dm-display/shared";
import type { LoadError } from "../i18n/catalog";
import { ALL_WORLDS } from "./pages";

/** What the server answered for one World's Scenario. */
export type ScenarioEntry =
  | { kind: "ok"; markdown: string; warnings: ApiScenarioResponse["warnings"] }
  | { kind: "absent" }
  | { kind: "error"; error: LoadError };

/** The Scenarios loaded so far, by World. */
export type ScenarioCache = Readonly<Record<string, ScenarioEntry>>;

/** What the Page shows for the selected World. */
export type ScenarioState =
  { kind: "pickWorld" } | { kind: "loading" } | ScenarioEntry;

export const scenarioState = (
  cache: ScenarioCache,
  world: string,
): ScenarioState => {
  if (world === ALL_WORLDS) return { kind: "pickWorld" };
  return cache[world] ?? { kind: "loading" };
};

/** A World is fetched when it is selected and not loaded yet. */
export const needsFetch = (cache: ScenarioCache, world: string): boolean =>
  world !== ALL_WORLDS && cache[world] === undefined;

/**
 * A refresh keeps what the selected World shows until its new copy arrives
 * and forgets the others, which load again when selected.
 */
export const keepOnly = (
  cache: ScenarioCache,
  world: string,
): ScenarioCache => {
  const kept = cache[world];
  return kept === undefined ? {} : { [world]: kept };
};
