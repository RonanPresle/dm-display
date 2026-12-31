import type { ApiScenarioResponse } from "@dm-display/shared";
import { listWorlds } from "../storage/layout.ts";
import { readScenario, writeScenario } from "../storage/scenario-file.ts";
import { openContent } from "./content.ts";
import {
  notFound,
  type EntryResult,
  type Saved,
  type WriteFailure,
} from "./result.ts";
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

/**
 * Replaces the Scenario of an existing World if its ETag is `expected`, or
 * creates it when `expected` is `null` and there is none.
 */
export async function saveScenario(
  dataDir: string,
  world: string,
  markdown: string,
  expected: string | null,
): Promise<Saved<ApiScenarioResponse["scenario"]> | WriteFailure> {
  if (!(await listWorlds(dataDir)).names.includes(world)) return notFound;
  const written = await writeScenario(dataDir, world, markdown, expected);
  if (!written.ok) return written;
  const content = openContent(dataDir);
  return {
    ok: true,
    entity: scenarioView(written.markdown).scenario,
    etag: written.etag,
    warnings: await scenarioWarnings(content, world, written.markdown),
  };
}
