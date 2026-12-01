import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { talentFileSchema, type Talent } from "@dm-display/shared";
import { errMsg } from "./rules-scanner.ts";

export type ValidateTalentResult =
  | { ok: true; talents: Talent[]; filePath: string }
  | { ok: false; errors: string[] };

const fail = (...errors: string[]) => ({ ok: false as const, errors });
const fmtIssue = (i: { path: PropertyKey[]; message: string }) =>
  i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message;

export async function validateTalentFile(
  filePath: string,
  _opts?: { talentsDir?: string; envFile?: string },
): Promise<ValidateTalentResult> {
  const resolved = resolve(filePath);
  let text: string;
  try {
    if (!(await stat(resolved)).isFile())
      return fail(`Not a file: ${resolved}`);
    text = await readFile(resolved, "utf8");
  } catch (e) {
    const missing = (e as NodeJS.ErrnoException).code === "ENOENT";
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
  const parsed = talentFileSchema.safeParse(raw);
  if (!parsed.success) return fail(...parsed.error.issues.map(fmtIssue));
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const { id } of parsed.data) {
    if (seen.has(id)) errors.push(`Duplicate talent id "${id}" within file`);
    else seen.add(id);
  }
  if (errors.length) return fail(...errors);
  return { ok: true, talents: parsed.data, filePath: resolved };
}
