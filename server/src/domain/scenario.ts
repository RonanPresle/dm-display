import type { ApiScenarioResponse } from "@dm-display/shared";
import { readScenario } from "../storage/scenario-file.ts";
import { openContent } from "./content.ts";
import type { EntryResult } from "./result.ts";
import { scenarioView, scenarioWarnings } from "./views.ts";

/** The Scenario of `GET /api/worlds/{world}/scenario`. */
export async function getScenario(
  dataDir: string,
  world: string,
): Promise<EntryResult<ApiScenarioResponse["scenario"]>> {
  const file = await readScenario(dataDir, world);
  if (!file.ok) return file;
  const content = openContent(dataDir);
  return {
    ok: true,
    entity: scenarioView(file.markdown).scenario,
    etag: file.etag,
    warnings: await scenarioWarnings(content, world, file.markdown),
  };
}
