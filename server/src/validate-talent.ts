import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { talentFileSchema, type Talent } from "@dm-display/shared";

export type ValidateTalentResult =
  | { ok: true; talents: Talent[]; filePath: string }
  | { ok: false; errors: string[] };

export async function validateTalentFile(
  filePath: string,
  _opts?: { talentsDir?: string; envFile?: string },
): Promise<ValidateTalentResult> {
  const resolved = resolve(filePath);
  const raw: unknown = JSON.parse(await readFile(resolved, "utf8"));
  const parsed = talentFileSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: ["invalid"] };
  return { ok: true, talents: parsed.data, filePath: resolved };
}
