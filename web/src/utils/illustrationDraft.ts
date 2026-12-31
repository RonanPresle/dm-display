/** An Illustration as its editor holds it, and how it is read and written. */
import {
  apiIllustrationResponseSchema,
  apiImageResponseSchema,
  englishText,
  frenchText,
  type ApiIllustrationResponse,
} from "@dm-display/shared";
import {
  commonImageUrl,
  createIllustration,
  deleteIllustration,
  getIllustration,
  replaceIllustration,
  uploadImage,
  worldImageUrl,
} from "../api/client";
import type { CreateAccess, EntryAccess } from "../hooks/useEntryEditor";
import { readReply, type ApiReply, type Fetch } from "./apiResponse";
import type { IllustrationCategory } from "./illustrationScope";

export type IllustrationEntryWithWorld =
  ApiIllustrationResponse["illustration"];

export type IllustrationDraft = {
  nameFr: string;
  nameEn: string;
  category: IllustrationCategory;
  /** A World's name, or `""` for Common. */
  world: string;
  /** The image chosen and not saved yet. */
  picked: File | null;
};

export const illustrationDraft = (
  entry: IllustrationEntryWithWorld,
): IllustrationDraft => ({
  nameFr: frenchText(entry.title) ?? "",
  nameEn: englishText(entry.title) ?? "",
  category: entry.category,
  world: entry.world ?? "",
  picked: null,
});

/** Where the saved image of an entry is served. */
export const illustrationImageUrl = ({
  world,
  file,
}: IllustrationEntryWithWorld) =>
  world === null ? commonImageUrl(file) : worldImageUrl(world, file);

/**
 * Reads saved images back as files, once each, so that the uploader sees the
 * same file when a save is sent again.
 */
function downloader() {
  const done = new Map<string, File>();
  return async (
    entry: IllustrationEntryWithWorld,
    fetchFn: Fetch,
  ): Promise<{ file: File } | { refused: ApiReply }> => {
    const url = illustrationImageUrl(entry);
    const known = done.get(url);
    if (known) return { file: known };
    const response = await fetchFn(url, {});
    if (!response.ok) {
      const error: unknown = await response.json().catch(() => null);
      return { refused: { response, error } };
    }
    const blob = await response.blob();
    const name = entry.file.slice(entry.file.lastIndexOf("/") + 1);
    const file = new File([blob], name, { type: blob.type });
    done.set(url, file);
    return { file };
  };
}

/** The folder under `images/` that holds Illustrations. */
const FOLDER = "illustrations";

/**
 * Uploads each picked image once per scope, so a save sent again (refused, or
 * stale) leaves no copy behind.
 */
function uploader() {
  const done = new WeakMap<File, Map<string, string>>();
  return async (
    file: File,
    world: string,
    fetchFn: Fetch,
  ): Promise<{ path: string } | { refused: ApiReply }> => {
    const paths = done.get(file) ?? new Map<string, string>();
    const known = paths.get(world);
    if (known !== undefined) return { path: known };
    const reply = await uploadImage(world || null, FOLDER, file, fetchFn);
    const body = readReply(reply, apiImageResponseSchema);
    if (!body.ok) return { refused: reply };
    done.set(file, paths.set(world, body.data.path));
    return body.data;
  };
}

/** The draft's fields; the server drops the blank languages. */
const fields = (draft: IllustrationDraft, file: string) => ({
  file,
  title: { fr: draft.nameFr, en: draft.nameEn },
  category: draft.category,
  world: draft.world || null,
});

/**
 * `send` with the image's path in the draft's scope: the picked image's once
 * uploaded, else the saved one's, copied there first when the scope changes.
 */
function withImage() {
  const upload = uploader();
  const download = downloader();
  return async (
    draft: IllustrationDraft,
    saved: IllustrationEntryWithWorld | null,
    fetchFn: Fetch,
    send: (file: string) => Promise<ApiReply>,
  ) => {
    let image = draft.picked;
    if (!image && saved && draft.world !== (saved.world ?? "")) {
      const copy = await download(saved, fetchFn);
      if ("refused" in copy) return copy.refused;
      image = copy.file;
    }
    if (!image) return send(saved?.file ?? "");
    const uploaded = await upload(image, draft.world, fetchFn);
    return "refused" in uploaded ? uploaded.refused : send(uploaded.path);
  };
}

const illustrationReply = apiIllustrationResponseSchema.transform(
  ({ illustration, warnings }) => ({ entry: illustration, warnings }),
);

export function illustrationAccess(
  id: string,
): EntryAccess<IllustrationEntryWithWorld, IllustrationDraft> {
  const saving = withImage();
  return {
    load: (fetchFn, signal) => getIllustration(id, fetchFn, signal),
    replace: (draft, entry, etag, fetchFn) =>
      saving(draft, entry, fetchFn, (file) =>
        replaceIllustration(
          { id: entry.id, ...fields(draft, file) },
          etag,
          fetchFn,
        ),
      ),
    remove: (entry, etag, fetchFn) =>
      deleteIllustration(entry.id, etag, fetchFn),
    schema: illustrationReply,
    toDraft: illustrationDraft,
  };
}

/** A blank Illustration in `world` (`""` for Common) under `category`. */
export function newIllustrationAccess(
  world: string,
  category: IllustrationCategory,
): CreateAccess<IllustrationEntryWithWorld, IllustrationDraft> {
  const saving = withImage();
  return {
    draft: { nameFr: "", nameEn: "", category, world, picked: null },
    // The editor saves only once an image is picked.
    create: (draft, fetchFn) =>
      saving(draft, null, fetchFn, (file) =>
        createIllustration(fields(draft, file), fetchFn),
      ),
    schema: illustrationReply,
  };
}
