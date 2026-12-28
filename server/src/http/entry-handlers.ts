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
import { openDataDir } from "../storage/layout.ts";
import { fail, send, sendError } from "./send.ts";
import { pathParams, type Handler } from "./exchange.ts";

/** A GET of one entry, as the body's `key`. */
const entry =
  <T>(
    key: string,
    schema: Parameters<typeof pathParams<T>>[0],
    read: (content: Content, params: T) => Promise<EntryResult<unknown>>,
  ): Handler =>
  async (context, x) => {
    const params = pathParams(schema, context, x);
    if (!params) return fail(x.res, "invalidPath");
    const open = await openDataDir(x.dataDir);
    if (!open.ok) return sendError(x.res, open.error, {});
    const got = await read(openContent(open.data), params);
    if (!got.ok) return fail(x.res, got.code);
    const headers: Record<string, string> = {};
    if (got.etag !== undefined) headers["ETag"] = `"${got.etag}"`;
    const body = { [key]: got.entity, warnings: got.warnings };
    send(x.res, 200, body, headers);
  };

const catalogEntry = <Item extends { id: string }, Entity>(
  key: string,
  resource: CatalogResource<Item, Entity>,
) =>
  entry(key, entryParams, (content, { id }) => getEntry(resource, content, id));

const npcEntry = entry("npc", npcParams, (content, { world, stem }) =>
  getNpc(content, world, stem),
);

export const entryHandlers = {
  getTalent: catalogEntry("talent", TALENTS),
  getSkill: catalogEntry("skill", SKILLS),
  getState: catalogEntry("state", STATES),
  getQuality: catalogEntry("quality", QUALITIES),
  getIllustration: catalogEntry("illustration", ILLUSTRATIONS),
  getNpc: npcEntry,
};
