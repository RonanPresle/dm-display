/** The writes of an NPC, one file per NPC (ADR 0007). */
import {
  englishText,
  frenchText,
  npcSchema,
  type Npc,
} from "@dm-display/shared";
import {
  createDocument,
  liveStems,
  replaceDocument,
  trashDocument,
  trashedStems,
} from "../storage/document-writer.ts";
import { listWorlds, npcsDir } from "../storage/layout.ts";
import { withFileLock } from "../storage/writer.ts";
import { openContent } from "./content.ts";
import { getNpc } from "./npcs.ts";
import { notFound, type Saved, type WriteFailure } from "./result.ts";
import { slug } from "./slug.ts";

const fileOf = (world: string, stem: string) =>
  `${npcsDir(world)}/${stem}.json`;

/** Held by create and delete, so that a deleted stem is never reused. */
const withStems = <T>(world: string, task: () => Promise<T>) =>
  withFileLock(`ids:${npcsDir(world)}`, task);

/** The NPC as the data now gives it, read after the write. */
async function saved(
  dataDir: string,
  world: string,
  stem: string,
  etag: string,
): Promise<Saved<Npc>> {
  const got = await getNpc(openContent(dataDir), world, stem);
  if (!got.ok) throw new Error(`Saved NPC ${stem} cannot be read back`);
  return { ...got, etag };
}

/**
 * Adds an NPC to an existing World, under the slug of its French name (else
 * English), then `-2`, `-3`… on a clash with a live or deleted file.
 */
export async function createNpc(
  dataDir: string,
  world: string,
  value: Npc,
): Promise<(Saved<Npc> & { stem: string }) | WriteFailure> {
  if (!(await listWorlds(dataDir)).names.includes(world)) return notFound;
  const name = frenchText(value.name) ?? englishText(value.name) ?? "";
  const base = slug(name, "npc");
  const dir = npcsDir(world);
  return withStems(world, async () => {
    const live = await liveStems(dataDir, dir);
    if (!live) return { ok: false, code: "forbidden" };
    const trashed = await trashedStems(dataDir, dir);
    const taken = new Set(
      [...live, ...trashed].map((stem) => stem.toLowerCase()),
    );
    for (let n = 1; ; n++) {
      const stem = n === 1 ? base : `${base}-${n}`;
      if (taken.has(stem)) continue;
      const path = fileOf(world, stem);
      const made = await createDocument(dataDir, path, value, npcSchema);
      if (made.ok)
        return { ...(await saved(dataDir, world, stem, made.etag)), stem };
      taken.add(stem);
    }
  });
}

/** Whether a read gives this NPC: a write touches no other file. */
async function isListed(dataDir: string, world: string, stem: string) {
  return (await getNpc(openContent(dataDir), world, stem)).ok;
}

/** Replaces the NPC's file, if its ETag is `expected`. */
export async function replaceNpc(
  dataDir: string,
  world: string,
  stem: string,
  value: Npc,
  expected: string,
): Promise<Saved<Npc> | WriteFailure> {
  if (!(await isListed(dataDir, world, stem))) return notFound;
  const path = fileOf(world, stem);
  const written = await replaceDocument(
    dataDir,
    path,
    value,
    npcSchema,
    expected,
  );
  return written.ok ? saved(dataDir, world, stem, written.etag) : written;
}

/** Moves the NPC's file to `.trash/`, if its ETag is `expected`. */
export async function deleteNpc(
  dataDir: string,
  world: string,
  stem: string,
  expected: string,
): Promise<{ ok: true } | WriteFailure> {
  return withStems(world, async () => {
    if (!(await isListed(dataDir, world, stem))) return notFound;
    return trashDocument(dataDir, fileOf(world, stem), expected);
  });
}
