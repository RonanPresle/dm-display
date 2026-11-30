import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { npcSchema, type Npc } from "@dm-display/shared";

export type ValidateNpcResult =
  | { ok: true; npc: Npc; filePath: string }
  | { ok: false; errors: string[] };

export async function validateNpcFile(
  filePath: string,
): Promise<ValidateNpcResult> {
  const resolved = resolve(filePath);
  const raw: unknown = JSON.parse(await readFile(resolved, "utf8"));
  const parsed = npcSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: ["Invalid NPC"] };
  return { ok: true, npc: parsed.data, filePath: resolved };
}
