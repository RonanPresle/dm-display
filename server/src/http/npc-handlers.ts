/** POST, PUT and DELETE of the NPCs. */
import { npcSchema } from "@dm-display/shared";
import { npcParams, worldParams } from "@dm-display/shared/openapi";
import { createNpc, deleteNpc, replaceNpc } from "../domain/npc-writes.ts";
import { dataDirOf, pathParams, type Handler } from "./exchange.ts";
import { fail, sendInvalid } from "./send.ts";
import {
  ifMatch,
  isJson,
  readBody,
  refuse,
  sendSaved,
} from "./write-exchange.ts";

/** An NPC's Free text fields, packed before the schema checks them. */
const FREE_TEXT = [
  "name",
  "talents.*.note",
  "abilities.*.name",
  "abilities.*.description",
  "weapons.*.name",
  "equipment.*",
  "notes",
];

const createNpcHandler: Handler = async (context, x) => {
  const params = pathParams(worldParams, context, x);
  if (!params) return fail(x.res, "invalidPath");
  const dataDir = await dataDirOf(x);
  if (dataDir === undefined) return;
  if (!isJson(x.req)) return fail(x.res, "unsupportedMediaType");
  const body = await readBody(x.req, npcSchema, FREE_TEXT);
  if (!body.ok) return sendInvalid(x.res, body.issues);
  const made = await createNpc(dataDir, params.world, body.value);
  if (!made.ok) return refuse(x, made);
  const world = encodeURIComponent(params.world);
  const location = `/api/worlds/${world}/npcs/${made.stem}`;
  sendSaved(x, 201, "npc", made, { Location: location });
};

const replaceNpcHandler: Handler = async (context, x) => {
  const params = pathParams(npcParams, context, x);
  if (!params) return fail(x.res, "invalidPath");
  const dataDir = await dataDirOf(x);
  if (dataDir === undefined) return;
  if (!isJson(x.req)) return fail(x.res, "unsupportedMediaType");
  const expected = ifMatch(x.req);
  if (expected === undefined) return fail(x.res, "preconditionRequired");
  const body = await readBody(x.req, npcSchema, FREE_TEXT);
  if (!body.ok) return sendInvalid(x.res, body.issues);
  const { world, stem } = params;
  const saved = await replaceNpc(dataDir, world, stem, body.value, expected);
  if (!saved.ok) return refuse(x, saved);
  sendSaved(x, 200, "npc", saved, {});
};

const deleteNpcHandler: Handler = async (context, x) => {
  const params = pathParams(npcParams, context, x);
  if (!params) return fail(x.res, "invalidPath");
  const dataDir = await dataDirOf(x);
  if (dataDir === undefined) return;
  const expected = ifMatch(x.req);
  if (expected === undefined) return fail(x.res, "preconditionRequired");
  const gone = await deleteNpc(dataDir, params.world, params.stem, expected);
  if (!gone.ok) return refuse(x, gone);
  x.res.writeHead(204, { "Cache-Control": "no-store" }).end();
};

export const npcHandlers = {
  createNpc: createNpcHandler,
  replaceNpc: replaceNpcHandler,
  deleteNpc: deleteNpcHandler,
};
