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
import { openContent } from "../domain/content.ts";
import { getNpc } from "../domain/npcs.ts";
import {
  anyScope,
  getHandler,
  namedScope,
  paramsOf,
  type ScopeOfRequest,
} from "./exchange.ts";

const catalogEntry = <
  Item extends { id: string },
  Entity,
  Stored extends { id: string },
>(
  key: string,
  resource: CatalogResource<Item, Entity, Stored>,
  scope: ScopeOfRequest,
) =>
  getHandler(key, paramsOf(entryParams), (dataDir, { id }, x) =>
    getEntry(resource, openContent(dataDir), id, scope(x)),
  );

const npcEntry = getHandler(
  "npc",
  paramsOf(npcParams),
  (dataDir, { world, stem }) => getNpc(openContent(dataDir), world, stem),
);

export const entryHandlers = {
  getTalent: catalogEntry("talent", TALENTS, anyScope),
  getSkill: catalogEntry("skill", SKILLS, anyScope),
  getState: catalogEntry("state", STATES, anyScope),
  getQuality: catalogEntry("quality", QUALITIES, anyScope),
  getIllustration: catalogEntry("illustration", ILLUSTRATIONS, namedScope),
  getNpc: npcEntry,
};
