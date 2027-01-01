/** GET and PUT of a World's Scenario. */
import { scenarioSchema, worldParams } from "@dm-display/shared/openapi";
import { getScenario, saveScenario } from "../domain/scenario.ts";
import { getHandler, paramsOf } from "./exchange.ts";
import { fileHandler } from "./write-exchange.ts";

const params = paramsOf(worldParams);

export const scenarioHandlers = {
  getScenario: getHandler("scenario", params, (dataDir, { world }) =>
    getScenario(dataDir, world),
  ),
  replaceScenario: fileHandler({
    params,
    schema: scenarioSchema,
    freeText: [],
    key: "scenario",
    save: (dataDir, { world }, { markdown }, expected) =>
      saveScenario(dataDir, world, markdown, expected),
  }),
};
