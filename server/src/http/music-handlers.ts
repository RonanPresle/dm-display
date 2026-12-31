/** GET and PUT of the track list of Common or a World. */
import { trackListSchema } from "@dm-display/shared";
import { worldParams } from "@dm-display/shared/openapi";
import type { Context } from "openapi-backend";
import { getTrackList, saveTrackList } from "../domain/music.ts";
import {
  dataDirOf,
  pathParams,
  type Exchange,
  type Handler,
} from "./exchange.ts";
import { fail, send, sendInvalid } from "./send.ts";
import {
  fileExpected,
  isJson,
  readBody,
  refuse,
  sendSaved,
} from "./write-exchange.ts";

/** The World a request names, `null` for Common; `undefined` when unsafe. */
type WorldOf = (context: Context, x: Exchange) => string | null | undefined;
const commonScope: WorldOf = () => null;
const worldScope: WorldOf = (context, x) =>
  pathParams(worldParams, context, x)?.world;

/** `{ music, warnings }` under the file's ETag, or its error. */
const get =
  (worldOf: WorldOf): Handler =>
  async (context, x) => {
    const world = worldOf(context, x);
    if (world === undefined) return fail(x.res, "invalidPath");
    const dataDir = await dataDirOf(x);
    if (dataDir === undefined) return;
    const got = await getTrackList(dataDir, world);
    if (!got.ok) return fail(x.res, got.code);
    const body = { music: got.entity, warnings: got.warnings };
    send(x.res, 200, body, { ETag: `"${got.etag}"` });
  };

const replace =
  (worldOf: WorldOf): Handler =>
  async (context, x) => {
    const world = worldOf(context, x);
    if (world === undefined) return fail(x.res, "invalidPath");
    const dataDir = await dataDirOf(x);
    if (dataDir === undefined) return;
    if (!isJson(x.req)) return fail(x.res, "unsupportedMediaType");
    const expected = fileExpected(x.req);
    if (expected === undefined) return fail(x.res, "preconditionRequired");
    const body = await readBody(x.req, trackListSchema, []);
    if (!body.ok) return sendInvalid(x.res, body.issues);
    const saved = await saveTrackList(dataDir, world, body.value, expected);
    if (!saved.ok) return refuse(x, saved);
    sendSaved(x, expected === null ? 201 : 200, "music", saved, {});
  };

export const musicHandlers = {
  getCommonMusic: get(commonScope),
  replaceCommonMusic: replace(commonScope),
  getWorldMusic: get(worldScope),
  replaceWorldMusic: replace(worldScope),
};
