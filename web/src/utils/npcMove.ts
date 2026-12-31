/**
 * Moving an NPC: create it in the target World, then delete the source. A
 * failure halfway leaves a duplicate, never a loss.
 */
import {
  createdNpc,
  createNpc,
  deleteNpc,
  getNpc,
  replaceNpc,
  worldImageUrl,
  type NpcKey,
} from "../api/client";
import { PORTRAIT_MISSING } from "../i18n/catalog";
import type { ApiReply, Fetch } from "./apiResponse";
import { imageDownloader } from "./imageDownloader";
import type { NpcDraft, SavingNpc } from "./npcDraft";

/**
 * Why the NPC `key` is no longer the version `etag`, if so: nothing is copied
 * then. A change is answered as the DELETE would, with a 412.
 */
async function changed(
  key: NpcKey,
  etag: string,
  fetchFn: Fetch,
): Promise<ApiReply | null> {
  const reply = await getNpc(key, fetchFn, new AbortController().signal);
  if (!reply.response.ok) return reply;
  const current = reply.response.headers.get("ETag");
  if (current === etag || current === null) return null;
  return {
    error: { error: { code: "preconditionFailed", params: {} } },
    response: new Response(null, { status: 412, headers: { ETag: current } }),
  };
}

/** A missing portrait file is answered with what the GM can do about it. */
const unreadable = ({ response, error }: ApiReply, file: string): ApiReply =>
  response.status === 404
    ? {
        response,
        error: { error: { code: PORTRAIT_MISSING, params: { file } } },
      }
    : { response, error };

/** The NPC already created in the target by a move that did not finish. */
type Copy = { key: NpcKey; etag: string; created: Response };

/** The copy a creation answered, if it says which one. */
function copyOf(created: Response): Copy | null {
  const key = createdNpc(created);
  const etag = created.headers.get("ETag");
  if (!key || etag === null) return null;
  return { key, etag, created };
}

/**
 * Creates the draft's NPC in its World, or writes it over the copy a former
 * try left there. The reply's `response` is the creation's: it says where.
 */
function copier(saving: SavingNpc) {
  let copy: Copy | null = null;
  const rewrite = async (draft: NpcDraft, made: Copy, fetchFn: Fetch) => {
    const reply = await saving(draft, fetchFn, (body) =>
      replaceNpc(made.key, body, made.etag, fetchFn),
    );
    // Gone or edited by hand since: it is left as it is, and another is made.
    if (reply.response.status === 404 || reply.response.status === 412)
      return null;
    if (!reply.response.ok) return reply;
    made.etag = reply.response.headers.get("ETag") ?? made.etag;
    return { ...reply, response: made.created };
  };
  return async (draft: NpcDraft, fetchFn: Fetch) => {
    if (copy?.key.world === draft.world) {
      const reply = await rewrite(draft, copy, fetchFn);
      if (reply) return reply;
    }
    const reply = await saving(draft, fetchFn, (body) =>
      createNpc(draft.world, body, fetchFn),
    );
    if (reply.response.ok) copy = copyOf(reply.response);
    return reply;
  };
}

/** Saves a draft whose World is not `key`'s: moves the NPC file there. */
export function npcMover(key: NpcKey, saving: SavingNpc) {
  const download = imageDownloader();
  const copy = copier(saving);
  return async (
    draft: NpcDraft,
    etag: string,
    fetchFn: Fetch,
  ): Promise<ApiReply> => {
    const stale = await changed(key, etag, fetchFn);
    if (stale) return stale;
    let { picked } = draft;
    // The saved portrait is under the source World: the target needs its own.
    if (!picked && draft.portrait) {
      const url = worldImageUrl(key.world, draft.portrait);
      const saved = await download(url, fetchFn);
      if ("refused" in saved) return unreadable(saved.refused, draft.portrait);
      picked = saved.file;
    }
    const written = await copy({ ...draft, picked }, fetchFn);
    if (!written.response.ok) return written;
    const removed = await deleteNpc(key, etag, fetchFn);
    return removed.response.ok ? written : removed;
  };
}
