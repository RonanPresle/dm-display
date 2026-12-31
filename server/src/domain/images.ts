/** Image files, which the API only ever creates (ADR 0004). */
import { mkdir, realpath } from "node:fs/promises";
import { extname, join, sep } from "node:path";
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "@dm-display/shared";
import {
  listWorlds,
  scopeDir,
  scopeWorld,
  type Scope,
} from "../storage/layout.ts";
import { createFile } from "../storage/writer.ts";
import { imageType } from "./image-magic.ts";
import type { DomainCode } from "./result.ts";
import { slug } from "./slug.ts";

/** A file as sent: its bytes, declared type and original filename. */
export type Upload = { bytes: Uint8Array; type: string; name: string };

/** The name's own image extension, else the usual one of the type. */
function extensionOf({ name, type }: Upload) {
  const own = extname(name).toLowerCase();
  return IMAGE_TYPES[own]
    ? { own, ext: own }
    : {
        own: "",
        ext: Object.keys(IMAGE_TYPES).find((e) => IMAGE_TYPES[e] === type),
      };
}

/** Whether `dir` is still under `root` once its symlinks are followed. */
const inside = async (root: string, dir: string) =>
  (await realpath(dir)).startsWith(`${root}${sep}`);

/**
 * Writes the upload to `<scope>/images/<folder>/<slug of its name>.<ext>`.
 * `dataDir` is the real path `openDataDir` gave, `folder` a safe segment.
 * `path` is relative to `images/`, as catalogs and portraits name a file.
 */
export async function createImage(
  dataDir: string,
  scope: Scope,
  folder: string,
  upload: Upload,
): Promise<{ ok: true; path: string } | { ok: false; code: DomainCode }> {
  const world = scopeWorld(scope);
  if (world !== null && !(await listWorlds(dataDir)).names.includes(world))
    return { ok: false, code: "notFound" };
  if (upload.bytes.length > IMAGE_MAX_BYTES)
    return { ok: false, code: "payloadTooLarge" };
  const { own, ext } = extensionOf(upload);
  if (!ext || IMAGE_TYPES[ext] !== upload.type)
    return { ok: false, code: "imageTypeMismatch" };
  if (imageType(upload.bytes) !== upload.type)
    return { ok: false, code: "imageTypeMismatch" };
  const dir = join(dataDir, scopeDir(scope), "images", folder);
  await mkdir(dir, { recursive: true });
  if (!(await inside(dataDir, dir))) return { ok: false, code: "forbidden" };
  const stem = slug(
    upload.name.slice(0, upload.name.length - own.length),
    "image",
  );
  const file = await createFile(dir, stem, ext, upload.bytes);
  return { ok: true, path: `${folder}/${file}` };
}
