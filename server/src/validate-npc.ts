import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { npcSchema, type Npc } from "@dm-display/shared";

export type ValidateNpcResult =
  | { ok: true; npc: Npc; filePath: string }
  | { ok: false; errors: string[] };

const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));
const fmtIssue = (i: { path: PropertyKey[]; message: string }) =>
  i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message;

export async function validateNpcFile(
  filePath: string,
): Promise<ValidateNpcResult> {
  const resolved = resolve(filePath);
  let text: string;
  try {
    if (!(await stat(resolved)).isFile()) {
      return { ok: false, errors: [`Not a file: ${resolved}`] };
    }
    text = await readFile(resolved, "utf8");
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    const msg =
      code === "ENOENT"
        ? `File not found: ${resolved}`
        : `Cannot read file: ${errMsg(err)}`;
    return { ok: false, errors: [msg] };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    return { ok: false, errors: [`Invalid JSON: ${errMsg(err)}`] };
  }
  const parsed = npcSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map(fmtIssue) };
  }
  return { ok: true, npc: parsed.data, filePath: resolved };
}
