import { npcSchema, type Npc } from "@dm-display/shared";
import type { Content } from "./content.ts";
import { npcEntryWarnings } from "./entry-warnings.ts";
import { notFound, type EntryResult } from "./result.ts";

/** The NPC of `worlds/<world>/npcs/<stem>.json`, in its data-file shape. */
export async function getNpc(
  content: Content,
  world: string,
  stem: string,
): Promise<EntryResult<Npc>> {
  const { items, etagOf } = await content.npcs();
  const npc = items.find(
    (n) => n.world === world && n.filename === `${stem}.json`,
  );
  if (!npc) return notFound;
  return {
    ok: true,
    // Drops what the read model adds: `id`, `world`, `filename`.
    entity: npcSchema.parse(npc),
    etag: etagOf(npc),
    warnings: await npcEntryWarnings(content, npc),
  };
}
