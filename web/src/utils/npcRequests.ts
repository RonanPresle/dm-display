/** The requests on one NPC file, each answered with the NPC and where it is. */
import { apiNpcResponseSchema, type Npc } from "@dm-display/shared";
import {
  createdNpc,
  createNpc,
  getNpc,
  replaceNpc,
  type NpcKey,
} from "../api/client";
import type { EntryBody } from "../hooks/useEntryEditor";
import { NETWORK_ERRORS } from "../i18n/catalog";
import {
  readOutcome,
  refused,
  type ApiReply,
  type Fetch,
  type Outcome,
} from "./apiResponse";

/** An NPC and its file: a creation and a move pick a new one. */
export type NpcEntry = Npc & NpcKey;

export type NpcOutcome = Outcome<EntryBody<NpcEntry>>;

function npcAt(key: NpcKey | null, reply: ApiReply): NpcOutcome {
  const read = readOutcome(reply, apiNpcResponseSchema);
  if (!read.ok) return read;
  if (!key) return refused(NETWORK_ERRORS.invalidResponse);
  const { npc, warnings } = read.data;
  return { ...read, data: { entry: { ...npc, ...key }, warnings } };
}

export const readNpc = async (
  key: NpcKey,
  fetchFn: Fetch,
  signal: AbortSignal,
) => npcAt(key, await getNpc(key, fetchFn, signal));

export const overwriteNpc = async (
  key: NpcKey,
  body: Npc,
  etag: string,
  fetchFn: Fetch,
) => npcAt(key, await replaceNpc(key, body, etag, fetchFn));

export async function addNpc(world: string, body: Npc, fetchFn: Fetch) {
  const reply = await createNpc(world, body, fetchFn);
  return npcAt(createdNpc(reply.response), reply);
}
