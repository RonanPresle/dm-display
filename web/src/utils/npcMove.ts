/**
 * Moving an NPC: create it in the target World, then delete the source. A
 * failure halfway leaves a duplicate, never a loss.
 */
import { deleteNpc, worldImageUrl, type NpcKey } from "../api/client";
import { PORTRAIT_MISSING } from "../i18n/catalog";
import {
  deleted,
  isRefusedAs,
  refused,
  type Fetch,
  type Refused,
} from "./apiResponse";
import { imageDownloader } from "./imageDownloader";
import type { NpcDraft, SavingNpc } from "./npcDraft";
import { addNpc, overwriteNpc, readNpc, type NpcOutcome } from "./npcRequests";

/**
 * Why the NPC `key` is no longer the version `etag`, if so: nothing is copied
 * then. A change is refused as the DELETE would be, as stale.
 */
async function changed(
  key: NpcKey,
  etag: string,
  fetchFn: Fetch,
): Promise<Refused | null> {
  const read = await readNpc(key, fetchFn, new AbortController().signal);
  if (!read.ok) return read;
  return read.etag === etag || read.etag === null
    ? null
    : refused("preconditionFailed", {}, read.etag);
}

/** The NPC already created in the target by a move that did not finish. */
type Copy = { key: NpcKey; etag: string };

/**
 * Creates the draft's NPC in its World, or writes it over the copy a former
 * try left there.
 */
function copier(saving: SavingNpc) {
  let copy: Copy | null = null;
  const rewrite = async (draft: NpcDraft, made: Copy, fetchFn: Fetch) => {
    const written = await saving(draft, fetchFn, (body) =>
      overwriteNpc(made.key, body, made.etag, fetchFn),
    );
    // Gone or edited by hand since: it is left as it is, and another is made.
    if (
      isRefusedAs(written, "notFound") ||
      isRefusedAs(written, "preconditionFailed")
    )
      return null;
    if (written.ok) made.etag = written.etag ?? made.etag;
    return written;
  };
  return async (draft: NpcDraft, fetchFn: Fetch) => {
    if (copy?.key.world === draft.world) {
      const written = await rewrite(draft, copy, fetchFn);
      if (written) return written;
    }
    const made = await saving(draft, fetchFn, (body) =>
      addNpc(draft.world, body, fetchFn),
    );
    if (made.ok) {
      const { world, stem } = made.data.entry;
      copy =
        made.etag === null ? null : { key: { world, stem }, etag: made.etag };
    }
    return made;
  };
}

/** Saves a draft whose World is not `key`'s: moves the NPC file there. */
export function npcMover(key: NpcKey, saving: SavingNpc) {
  const download = imageDownloader(PORTRAIT_MISSING);
  const copy = copier(saving);
  return async (
    draft: NpcDraft,
    etag: string,
    fetchFn: Fetch,
  ): Promise<NpcOutcome> => {
    const stale = await changed(key, etag, fetchFn);
    if (stale) return stale;
    let { picked } = draft;
    // The saved portrait is under the source World: the target needs its own.
    if (!picked && draft.portrait) {
      const path = draft.portrait;
      const url = worldImageUrl(key.world, path);
      const saved = await download({ url, path }, fetchFn);
      if ("refused" in saved) return saved.refused;
      picked = saved.file;
    }
    const written = await copy({ ...draft, picked }, fetchFn);
    if (!written.ok) return written;
    const removed = await deleted(deleteNpc(key, etag, fetchFn));
    return removed.ok ? written : removed;
  };
}
