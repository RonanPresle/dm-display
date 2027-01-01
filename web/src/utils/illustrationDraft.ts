/** An Illustration as its editor holds it, and how it is read and written. */
import {
  apiIllustrationResponseSchema,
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
  worldImageUrl,
} from "../api/client";
import type {
  CreateAccess,
  EntryAccess,
  EntryBody,
} from "../hooks/useEntryEditor";
import { IMAGE_MISSING } from "../i18n/catalog";
import { deleted, outcomeOf, type Fetch, type Outcome } from "./apiResponse";
import { imageDownloader } from "./imageDownloader";
import { imageUploader } from "./imageUploader";
import type { IllustrationCategory } from "./illustrationScope";

export type IllustrationEntryWithWorld =
  ApiIllustrationResponse["illustration"];

export type IllustrationDraft = {
  titleFr: string;
  titleEn: string;
  category: IllustrationCategory;
  /** A World's name, or null for Common. */
  world: string | null;
  /** The image chosen and not saved yet. */
  picked: File | null;
};

export const illustrationDraft = (
  entry: IllustrationEntryWithWorld,
): IllustrationDraft => ({
  titleFr: frenchText(entry.title) ?? "",
  titleEn: englishText(entry.title) ?? "",
  category: entry.category,
  world: entry.world,
  picked: null,
});

/** Where the saved image of an entry is served. */
export const illustrationImageUrl = ({
  world,
  file,
}: IllustrationEntryWithWorld) =>
  world === null ? commonImageUrl(file) : worldImageUrl(world, file);

/** The folder under `images/` that holds Illustrations. */
const FOLDER = "illustrations";

/** The draft's fields; the server drops the blank languages. */
const fields = (draft: IllustrationDraft, file: string) => ({
  file,
  title: { fr: draft.titleFr, en: draft.titleEn },
  category: draft.category,
  world: draft.world,
});

type IllustrationOutcome = Outcome<EntryBody<IllustrationEntryWithWorld>>;

const illustrationOutcome = outcomeOf(
  apiIllustrationResponseSchema.transform(({ illustration, warnings }) => ({
    entry: illustration,
    warnings,
  })),
);

/**
 * `send` with the image's path in the draft's scope: the picked image's once
 * uploaded, else the saved one's, copied there first when the scope changes.
 */
function withImage() {
  const upload = imageUploader(FOLDER);
  const download = imageDownloader(IMAGE_MISSING);
  return async (
    draft: IllustrationDraft,
    saved: IllustrationEntryWithWorld | null,
    fetchFn: Fetch,
    send: (file: string) => Promise<IllustrationOutcome>,
  ): Promise<IllustrationOutcome> => {
    let image = draft.picked;
    if (!image && saved && draft.world !== saved.world) {
      const source = { url: illustrationImageUrl(saved), path: saved.file };
      const copy = await download(source, fetchFn);
      if ("refused" in copy) return copy.refused;
      image = copy.file;
    }
    if (!image) return send(saved?.file ?? "");
    const uploaded = await upload(image, draft.world, fetchFn);
    return "refused" in uploaded ? uploaded.refused : send(uploaded.path);
  };
}

/** The entry `id` of `world` (null for Common): an id may be in two scopes. */
export function illustrationAccess(
  id: string,
  world: string | null,
): EntryAccess<IllustrationEntryWithWorld, IllustrationDraft> {
  const saving = withImage();
  return {
    load: (fetchFn, signal) =>
      illustrationOutcome(getIllustration(id, world, fetchFn, signal)),
    replace: (draft, entry, etag, fetchFn) =>
      saving(draft, entry, fetchFn, (file) =>
        illustrationOutcome(
          replaceIllustration(
            { id: entry.id, ...fields(draft, file) },
            entry.world,
            etag,
            fetchFn,
          ),
        ),
      ),
    remove: (entry, etag, fetchFn) =>
      deleted(deleteIllustration(entry.id, entry.world, etag, fetchFn)),
    toDraft: illustrationDraft,
  };
}

/** A blank Illustration in `world` (null for Common) under `category`. */
export function newIllustrationAccess(
  world: string | null,
  category: IllustrationCategory,
): CreateAccess<IllustrationEntryWithWorld, IllustrationDraft> {
  const saving = withImage();
  return {
    draft: { titleFr: "", titleEn: "", category, world, picked: null },
    // The editor saves only once an image is picked.
    create: (draft, fetchFn) =>
      saving(draft, null, fetchFn, (file) =>
        illustrationOutcome(createIllustration(fields(draft, file), fetchFn)),
      ),
  };
}
