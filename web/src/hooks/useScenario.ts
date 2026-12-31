import {
  apiScenarioResponseSchema,
  type ApiScenarioResponse,
} from "@dm-display/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { getScenario } from "../api/client";
import { NETWORK_ERRORS } from "../i18n/catalog";
import { type Fetch, readReply, type LoadOutcome } from "../utils/apiResponse";
import { ALL_WORLDS } from "../utils/pages";
import {
  keepOnly,
  needsFetch,
  scenarioState,
  type ScenarioCache,
  type ScenarioEntry,
  type ScenarioState,
} from "../utils/scenarioCache";

const NOT_FOUND = "notFound";

const okEntry = (data: ApiScenarioResponse): ScenarioEntry => ({
  kind: "ok",
  markdown: data.scenario.markdown,
  warnings: data.warnings,
});

/** One World's Scenario; null when `signal` aborted the request. */
export async function fetchScenario(
  fetchFn: Fetch,
  world: string,
  signal: AbortSignal,
): Promise<ScenarioEntry | null> {
  try {
    const reply = await getScenario(world, fetchFn, signal);
    if (signal.aborted) return null;
    const body = readReply(reply, apiScenarioResponseSchema);
    if (body.ok) return okEntry(body.data);
    return body.error.code === NOT_FOUND
      ? { kind: "absent" }
      : { kind: "error", error: body.error };
  } catch {
    return signal.aborted
      ? null
      : {
          kind: "error",
          error: { code: NETWORK_ERRORS.unreachable, params: {} },
        };
  }
}

export type ScenarioResource = {
  state: ScenarioState;
  /** Loads the selected World's Scenario again; the other Worlds' are dropped. */
  refresh: () => Promise<LoadOutcome>;
  /** Shows what a write of `world`'s Scenario answered, ahead of a refresh. */
  saved: (world: string, data: ApiScenarioResponse) => void;
};

/**
 * The Scenario of the selected World, fetched when first shown and kept per
 * World until a refresh. Its errors show inside the Scenario Page.
 * `fetchFn` is injected for tests and defaults to the browser's `fetch`.
 */
export function useScenario(
  world: string,
  fetchFn: Fetch = globalThis.fetch,
): ScenarioResource {
  const [cache, setCache] = useState<ScenarioCache>({});
  const acRef = useRef<AbortController | null>(null);

  const load = useCallback(
    async (target: string): Promise<LoadOutcome> => {
      acRef.current?.abort();
      const ac = new AbortController();
      acRef.current = ac;
      const entry = await fetchScenario(fetchFn, target, ac.signal);
      if (entry === null || acRef.current !== ac) return "superseded";
      setCache((c) => ({ ...c, [target]: entry }));
      return entry.kind === "error" ? "failed" : "ok";
    },
    [fetchFn],
  );

  const missing = needsFetch(cache, world);
  useEffect(() => {
    if (missing) void load(world);
    return () => acRef.current?.abort();
  }, [world, missing, load]);

  const refresh = useCallback(async (): Promise<LoadOutcome> => {
    setCache((c) => keepOnly(c, world));
    return world === ALL_WORLDS ? "ok" : load(world);
  }, [world, load]);

  const saved = useCallback((target: string, data: ApiScenarioResponse) => {
    setCache((c) => ({ ...c, [target]: okEntry(data) }));
  }, []);

  return { state: scenarioState(cache, world), refresh, saved };
}
