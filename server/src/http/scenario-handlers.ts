/** GET and PUT of a World's Scenario. */
import type { IncomingMessage } from "node:http";
import { scenarioSchema, worldParams } from "@dm-display/shared/openapi";
import { getScenario, saveScenario } from "../domain/scenario.ts";
import { dataDirOf, pathParams, type Handler } from "./exchange.ts";
import { fail, send, sendInvalid } from "./send.ts";
import {
  ifMatch,
  isJson,
  readBody,
  refuse,
  sendSaved,
} from "./write-exchange.ts";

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

/**
 * The ETag a PUT replaces, `null` to create; `undefined` when neither
 * `If-Match` nor `If-None-Match: *` is sent.
 */
const expectedOf = (req: IncomingMessage) =>
  ifMatch(req) ?? (req.headers["if-none-match"] === "*" ? null : undefined);

const replaceScenarioHandler: Handler = async (context, x) => {
  const params = pathParams(worldParams, context, x);
  if (!params) return fail(x.res, "invalidPath");
  const dataDir = await dataDirOf(x);
  if (dataDir === undefined) return;
  if (!isJson(x.req)) return fail(x.res, "unsupportedMediaType");
  const expected = expectedOf(x.req);
  if (expected === undefined) return fail(x.res, "preconditionRequired");
  const body = await readBody(x.req, scenarioSchema, []);
  if (!body.ok) return sendInvalid(x.res, body.issues);
  const { markdown } = body.value;
  const saved = await saveScenario(dataDir, params.world, markdown, expected);
  if (!saved.ok) return refuse(x, saved);
  sendSaved(x, expected === null ? 201 : 200, "scenario", saved, {});
};

export const scenarioHandlers = {
  getScenario: getScenarioHandler,
  replaceScenario: replaceScenarioHandler,
};
