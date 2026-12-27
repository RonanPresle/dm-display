import { readScenario } from "../storage/scenario-file.ts";
import { openContent } from "./content.ts";
import type { DomainCode } from "./result.ts";
import { scenarioView, scenarioWarnings } from "./views.ts";

/** The body of `GET /api/worlds/{world}/scenario`. */
export async function getScenario(dataDir: string, world: string) {
  const file = await readScenario(dataDir, world);
  if (!file.ok)
    return { ok: false as const, code: file.code satisfies DomainCode };
  const content = openContent(dataDir);
  const warnings = await scenarioWarnings(content, world, file.markdown);
  return {
    ok: true as const,
    body: { ...scenarioView(file.markdown), warnings },
  };
}
