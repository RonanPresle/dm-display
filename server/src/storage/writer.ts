import { randomUUID } from "node:crypto";
import { lstat, open, readFile, rename, rm } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";
import { ensureDirInside } from "./dirs.ts";
import { errCode } from "./errors.ts";
import { fileEtag } from "./etag.ts";

/** The file-system step a test can make fail. */
export type WriterFs = { rename: typeof rename };
export const NODE_FS: WriterFs = { rename };

/** A write refused because the stored data changed; `etag` is the current one. */
export type StaleWrite = {
  ok: false;
  code: "preconditionFailed";
  etag: string | null;
};

/** Runs `change` if the stored `etag` is still the `expected` one. */
export const ifCurrent = async <R>(
  etag: string | null,
  expected: string | null,
  change: () => Promise<R>,
): Promise<R | StaleWrite> =>
  etag === expected
    ? change()
    : { ok: false, code: "preconditionFailed", etag };

/** Where deleted data goes, at the root of DATA_DIR, mirroring each path. */
export const TRASH = ".trash";

/** The form of every JSON file the server writes (ADR 0002 amendment). */
export const canonicalJson = (value: unknown) =>
  `${JSON.stringify(value, null, 2)}\n`;

/** `relPath` under `dataDir`; throws on a segment that is empty or hidden. */
export function dataPath(dataDir: string, relPath: string): string {
  const unsafe = relPath
    .split("/")
    .some((s) => s === "" || s.startsWith(".") || /[\\\0]/.test(s));
  if (unsafe) throw new Error(`Unsafe path: ${relPath}`);
  return join(dataDir, relPath);
}

const locks = new Map<string, Promise<unknown>>();

/** Runs `task` once every earlier task on the file at `path` has ended. */
export async function withFileLock<T>(
  path: string,
  task: () => Promise<T>,
): Promise<T> {
  const run = (locks.get(path) ?? Promise.resolve()).then(task);
  const settled = run.then(
    () => undefined,
    () => undefined,
  );
  locks.set(path, settled);
  try {
    return await run;
  } finally {
    if (locks.get(path) === settled) locks.delete(path);
  }
}

/**
 * Replaces the file at `path` through a hidden temp file, fsync and rename,
 * so a crash leaves the old file or the new one. Creates missing folders, and
 * throws if they lead outside `dataDir`.
 */
export async function writeAtomic(
  dataDir: string,
  path: string,
  data: string | Uint8Array,
  fs: WriterFs,
) {
  await ensureDirInside(dataDir, dirname(path));
  const temp = join(dirname(path), `.${basename(path)}.${randomUUID()}.tmp`);
  try {
    const handle = await open(temp, "wx");
    try {
      await handle.writeFile(data);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await fs.rename(temp, path);
  } finally {
    await rm(temp, { force: true });
  }
}

const exists = async (path: string) => {
  try {
    await lstat(path);
    return true;
  } catch (err) {
    if (errCode(err) === "ENOENT") return false;
    throw err;
  }
};

/** `<stem><ext>`, or `<stem>-2<ext>`, `-3`…: the first that nothing has. */
async function freePath(stem: string, ext: string) {
  let path = `${stem}${ext}`;
  for (let n = 2; await exists(path); n++) path = `${stem}-${n}${ext}`;
  return path;
}

/**
 * Writes a new file in `dir`, never over one already there, and gives the
 * name it got. `dir` must exist.
 */
export async function createFile(
  dataDir: string,
  dir: string,
  stem: string,
  ext: string,
  data: Uint8Array,
  fs: WriterFs = NODE_FS,
): Promise<string> {
  // Held from the check to the rename, so two writes never pick one name.
  return withFileLock(dir, async () => {
    const path = await freePath(join(dir, stem), ext);
    await writeAtomic(dataDir, path, data, fs);
    return basename(path);
  });
}

/**
 * Moves a file to the same path under `.trash/`, never over a file already
 * there: a later one of the same name gets `-2`, `-3`…
 */
export async function moveToTrash(
  dataDir: string,
  relPath: string,
  fs: WriterFs,
) {
  const source = dataPath(dataDir, relPath);
  const ext = extname(relPath);
  const stem = join(dataDir, TRASH, relPath.slice(0, -ext.length));
  await ensureDirInside(dataDir, dirname(source));
  await ensureDirInside(dataDir, dirname(stem));
  // Held from the check to the rename, so two moves never pick one name.
  await withFileLock(dirname(stem), async () => {
    await fs.rename(source, await freePath(stem, ext));
  });
}

/** The bytes of the file at `path`, or `undefined` when there is none. */
export async function readBytes(path: string): Promise<Buffer | undefined> {
  try {
    return await readFile(path);
  } catch (err) {
    if (errCode(err) === "ENOENT") return undefined;
    throw err;
  }
}

/** The ETag of the file's bytes, `null` when there is no file. */
export async function currentFileEtag(path: string): Promise<string | null> {
  const bytes = await readBytes(path);
  return bytes === undefined ? null : fileEtag(bytes);
}

/** A whole file (the Scenario) and its ETag, or `undefined` when missing. */
export async function readTextFile(dataDir: string, relPath: string) {
  const bytes = await readBytes(dataPath(dataDir, relPath));
  return bytes && { value: bytes.toString("utf8"), etag: fileEtag(bytes) };
}

/** `text` with LF line endings and one trailing newline. */
export const normalized = (text: string) =>
  `${text.replace(/\r\n?/g, "\n").replace(/\n+$/, "")}\n`;

/**
 * Writes a whole text file with LF lines and one trailing newline, if it
 * still has the ETag `expected` (`null`: it must not exist yet).
 */
export async function writeTextFile(
  dataDir: string,
  relPath: string,
  text: string,
  expected: string | null,
  fs: WriterFs = NODE_FS,
): Promise<{ ok: true; text: string; etag: string } | StaleWrite> {
  const path = dataPath(dataDir, relPath);
  return withFileLock(path, async () =>
    ifCurrent(await currentFileEtag(path), expected, async () => {
      const data = normalized(text);
      await writeAtomic(dataDir, path, data, fs);
      return { ok: true as const, text: data, etag: fileEtag(data) };
    }),
  );
}
