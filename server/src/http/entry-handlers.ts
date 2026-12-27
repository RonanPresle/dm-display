/** The single-entry GETs: `{ <entity>, warnings }` under a strong `ETag`. */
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
import { decodeSafeSegment } from "../storage/paths.ts";
import { fail, send, sendError } from "./send.ts";
import { rawParam, type Handler } from "./exchange.ts";

/** A path parameter, decoded; `null` when it is unsafe. */
type Param = (name: string) => string | null;
type Read = (content: Content) => Promise<EntryResult<unknown>>;

/**
 * A GET of one entry, as the body's `key`. `prepare` reads the path parameters
 * and gives `null` when one of them is unsafe.
 */
const entry =
  (key: string, prepare: (param: Param) => Read | null): Handler =>
  async (context, x) => {
    const read = prepare((name) =>
      decodeSafeSegment(rawParam(context, x, name)),
    );
    if (!read) return fail(x.res, "invalidPath");
    const open = await openDataDir(x.dataDir);
    if (!open.ok) return sendError(x.res, open.error);
    const got = await read(openContent(open.data));
    if (!got.ok) return sendError(x.res, { code: got.code, params: {} });
    const headers: Record<string, string> = {};
    if (got.etag !== undefined) headers["ETag"] = `"${got.etag}"`;
    const body = { [key]: got.entity, warnings: got.warnings };
    send(x.res, 200, body, headers);
  };

const catalogEntry = <Item extends { id: string }, Entity>(
  key: string,
  resource: CatalogResource<Item, Entity>,
) =>
  entry(key, (param) => {
    const id = param("id");
    return id === null ? null : (content) => getEntry(resource, content, id);
  });

const npcEntry = entry("npc", (param) => {
  const world = param("world");
  const stem = param("stem");
  if (world === null || stem === null) return null;
  return (content) => getNpc(content, world, stem);
});

export const entryHandlers = {
  getTalent: catalogEntry("talent", TALENTS),
  getSkill: catalogEntry("skill", SKILLS),
  getState: catalogEntry("state", STATES),
  getQuality: catalogEntry("quality", QUALITIES),
  getIllustration: catalogEntry("illustration", ILLUSTRATIONS),
  getNpc: npcEntry,
};
