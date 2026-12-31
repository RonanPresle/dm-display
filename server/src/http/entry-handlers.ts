/** The single-entry GETs: `{ <entity>, warnings }` under a strong `ETag`. */
import { entryParams, npcParams } from "@dm-display/shared/openapi";
import {
  getEntry,
  ILLUSTRATIONS,
  QUALITIES,
  SKILLS,
  STATES,
  TALENTS,
  type CatalogResource,
} from "../domain/catalog-resource.ts";
import { openContent, type Content } from "../domain/content.ts";
import { getNpc } from "../domain/npcs.ts";
import type { EntryResult } from "../domain/result.ts";
import { fail, send } from "./send.ts";
import {
  anyScope,
  dataDirOf,
  namedScope,
  pathParams,
  type Exchange,
  type Handler,
  type ScopeOfRequest,
} from "./exchange.ts";

/** A GET of one entry, as the body's `key`. */
const entry =
  <T>(
    key: string,
    schema: Parameters<typeof pathParams<T>>[0],
    read: (
      content: Content,
      params: T,
      x: Exchange,
    ) => Promise<EntryResult<unknown>>,
  ): Handler =>
  async (context, x) => {
    const params = pathParams(schema, context, x);
    if (!params) return fail(x.res, "invalidPath");
    const dataDir = await dataDirOf(x);
    if (dataDir === undefined) return;
    const got = await read(openContent(dataDir), params, x);
    if (!got.ok) return fail(x.res, got.code);
    const headers: Record<string, string> = {};
    if (got.etag !== undefined) headers["ETag"] = `"${got.etag}"`;
    const body = { [key]: got.entity, warnings: got.warnings };
    send(x.res, 200, body, headers);
  };

const catalogEntry = <
  Item extends { id: string },
  Entity,
  Stored extends { id: string },
>(
  key: string,
  resource: CatalogResource<Item, Entity, Stored>,
  scope: ScopeOfRequest,
) =>
  entry(key, entryParams, (content, { id }, x) =>
    getEntry(resource, content, id, scope(x)),
  );

const npcEntry = entry("npc", npcParams, (content, { world, stem }) =>
  getNpc(content, world, stem),
);

export const entryHandlers = {
  getTalent: catalogEntry("talent", TALENTS, anyScope),
  getSkill: catalogEntry("skill", SKILLS, anyScope),
  getState: catalogEntry("state", STATES, anyScope),
  getQuality: catalogEntry("quality", QUALITIES, anyScope),
  getIllustration: catalogEntry("illustration", ILLUSTRATIONS, namedScope),
  getNpc: npcEntry,
};
