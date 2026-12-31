import {
  countEntryUsage,
  type EntryUsage,
  type UsageTarget,
} from "@dm-display/shared";
import { loadErrorText } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import { loadScenarios, type UsageSources } from "../utils/usageSources";
import type { Deletion } from "./useDeletePrompt";

/**
 * The `ask` of an editor's Delete: counts what uses or cites `target`, and
 * words it. Anything not loaded refuses instead, so no count is ever wrong.
 */
export function useUsageQuestion(
  target: UsageTarget,
  usage: UsageSources,
  question: (count: EntryUsage) => string,
  fetchFn: Fetch | undefined,
): Deletion["ask"] {
  const { tx } = useCatalog();
  /** A list not loaded counts as empty: why nothing can be counted, if so. */
  const notCounted = () => {
    if (usage.lists.some((l) => l.isLoading)) return tx.dataDir.loading;
    const error = usage.lists.find((l) => l.error)?.error;
    return error ? loadErrorText(tx, error) : null;
  };
  return async (signal) => {
    const unready = notCounted();
    if (unready !== null) return { ok: false, error: unready };
    const loaded = await loadScenarios(
      usage.worlds,
      fetchFn ?? globalThis.fetch,
      signal,
    );
    if (!loaded.ok)
      return { ok: false, error: loadErrorText(tx, loaded.error) };
    const count = countEntryUsage(target, {
      ...usage.data,
      scenarios: loaded.scenarios,
    });
    return { ok: true, question: question(count) };
  };
}
