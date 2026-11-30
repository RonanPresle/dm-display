import { readFile, stat } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { npcSchema, type Npc } from "@dm-display/shared";
import { IMAGE_TYPES } from "./app.ts";
import { resolveSafeFile } from "./paths.ts";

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
  const { portrait } = parsed.data;
  if (portrait) {
    const ext = extname(portrait).toLowerCase();
    if (!IMAGE_TYPES[ext]) {
      return {
        ok: false,
        errors: [`portrait: Unsupported image extension: ${ext || "(none)"}`],
      };
    }
    const assetsDir = resolve(dirname(resolved), "..", "assets");
    const asset = await resolveSafeFile(assetsDir, [
      encodeURIComponent(portrait),
    ]);
    if (!asset.ok) {
      const msg =
        asset.status === 403
          ? `portrait: Portrait escapes assets directory: ${portrait}`
          : `portrait: Portrait file not found in ${assetsDir}: ${portrait}`;
      return { ok: false, errors: [msg] };
    }
  }
  return { ok: true, npc: parsed.data, filePath: resolved };
}
