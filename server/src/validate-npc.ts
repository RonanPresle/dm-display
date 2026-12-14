import { readFile, stat } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { npcSchema, pickText, type Npc } from "@dm-display/shared";
import { IMAGE_TYPES } from "./app.ts";
import { errCode, errMsg } from "./errors.ts";
import { resolveSafeFile } from "./paths.ts";

export type ValidateNpcResult =
  { ok: true; npc: Npc; filePath: string } | { ok: false; errors: string[] };

const fail = (...errors: string[]) => ({ ok: false as const, errors });
const fmtIssue = (i: { path: PropertyKey[]; message: string }) =>
  i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message;

export async function validateNpcFile(
  filePath: string,
): Promise<ValidateNpcResult> {
  const resolved = resolve(filePath);
  let text: string;
  try {
    if (!(await stat(resolved)).isFile())
      return fail(`Not a file: ${resolved}`);
    text = await readFile(resolved, "utf8");
  } catch (e) {
    const missing = errCode(e) === "ENOENT";
    return fail(
      missing
        ? `File not found: ${resolved}`
        : `Cannot read file: ${errMsg(e)}`,
    );
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    return fail(`Invalid JSON: ${errMsg(e)}`);
  }
  const parsed = npcSchema.safeParse(raw);
  if (!parsed.success) return fail(...parsed.error.issues.map(fmtIssue));
  const { portrait } = parsed.data;
  if (portrait) {
    const ext = extname(portrait).toLowerCase();
    if (!IMAGE_TYPES[ext])
      return fail(`portrait: Unsupported image extension: ${ext || "(none)"}`);
    const images = resolve(dirname(resolved), "..", "images");
    const segments = portrait.split("/").map(encodeURIComponent);
    const image = await resolveSafeFile(images, segments);
    if (!image.ok) {
      const msg =
        image.status === 403
          ? `Portrait escapes images directory: ${portrait}`
          : `Portrait file not found in ${images}: ${portrait}`;
      return fail(`portrait: ${msg}`);
    }
  }
  return { ok: true, npc: parsed.data, filePath: resolved };
}

export async function runCli(argv: string[]): Promise<number> {
  const target = argv.length === 1 ? argv[0]?.trim() : undefined;
  if (!target) {
    console.error("Usage: pnpm validate:npc <path>");
    return 1;
  }
  const res = await validateNpcFile(target);
  if (res.ok) {
    console.log(
      `Valid NPC: ${pickText(res.npc.name, "fr").text} (${res.filePath})`,
    );
    return 0;
  }
  for (const err of res.errors) console.error(err);
  return 1;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  void runCli(process.argv.slice(2)).then(
    (code) => (process.exitCode = code),
    (err: unknown) => {
      console.error(err);
      process.exitCode = 1;
    },
  );
}
