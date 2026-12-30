/** What counting a talent's uses reads before it is deleted. */
import type { UsageData } from "@dm-display/shared";
import type { LoadState } from "../hooks/useApiResource";
import { fetchScenario } from "../hooks/useScenario";
import type { LoadError } from "../i18n/catalog";
import type { Fetch } from "./apiResponse";

export type UsageSources = {
  /** How the loads behind `worlds` and `data` stand: all must have ended well. */
  lists: readonly Pick<LoadState, "isLoading" | "error">[];
  /** Every World: each may have a Scenario that cites the talent. */
  worlds: readonly string[];
  data: Omit<UsageData, "scenarios">;
};

type Scenarios =
  | { ok: true; scenarios: UsageData["scenarios"] }
  | { ok: false; error: LoadError };

/** Each World's Scenario as it is now; a World may have none. */
export async function loadScenarios(
  worlds: readonly string[],
  fetchFn: Fetch,
  signal: AbortSignal,
): Promise<Scenarios> {
  const loaded = await Promise.all(
    worlds.map(async (world) => ({
      world,
      entry: await fetchScenario(fetchFn, world, signal),
    })),
  );
  const scenarios: { world: string; markdown: string }[] = [];
  for (const { world, entry } of loaded) {
    if (entry?.kind === "error") return { ok: false, error: entry.error };
    if (entry?.kind === "ok")
      scenarios.push({ world, markdown: entry.markdown });
  }
  return { ok: true, scenarios };
}
