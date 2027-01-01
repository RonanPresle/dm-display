/** POST, PUT and DELETE of the NPCs. */
import { npcSchema } from "@dm-display/shared";
import { npcParams, worldParams } from "@dm-display/shared/openapi";
import { createNpc, deleteNpc, replaceNpc } from "../domain/npc-writes.ts";
import { paramsOf } from "./exchange.ts";
import {
  createHandler,
  deleteHandler,
  replaceHandler,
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

const inWorld = paramsOf(worldParams);
const inNpc = paramsOf(npcParams);

export const npcHandlers = {
  createNpc: createHandler({
    params: inWorld,
    schema: npcSchema,
    freeText: FREE_TEXT,
    key: "npc",
    create: (dataDir, { world }, npc) => createNpc(dataDir, world, npc),
    location: ({ stem }, { world }) =>
      `/api/worlds/${encodeURIComponent(world)}/npcs/${stem}`,
  }),
  replaceNpc: replaceHandler({
    params: inNpc,
    schema: npcSchema,
    freeText: FREE_TEXT,
    key: "npc",
    check: () => [],
    save: (dataDir, { world, stem }, npc, expected) =>
      replaceNpc(dataDir, world, stem, npc, expected),
  }),
  deleteNpc: deleteHandler(inNpc, (dataDir, { world, stem }, expected) =>
    deleteNpc(dataDir, world, stem, expected),
  ),
};
