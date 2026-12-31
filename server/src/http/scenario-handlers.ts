/** GET of a World's Scenario. */
import { worldParams } from "@dm-display/shared/openapi";
import { getScenario } from "../domain/scenario.ts";
import { dataDirOf, pathParams, type Handler } from "./exchange.ts";
import { fail, send } from "./send.ts";

/** `{ scenario, warnings }` under its ETag, or the file's error. */
const getScenarioHandler: Handler = async (context, x) => {
  const params = pathParams(worldParams, context, x);
  if (!params) return fail(x.res, "invalidPath");
  const dataDir = await dataDirOf(x);
  if (dataDir === undefined) return;
  const got = await getScenario(dataDir, params.world);
  if (!got.ok) return fail(x.res, got.code);
  const body = { scenario: got.entity, warnings: got.warnings };
  send(x.res, 200, body, { ETag: `"${got.etag}"` });
};

export const scenarioHandlers = { getScenario: getScenarioHandler };
