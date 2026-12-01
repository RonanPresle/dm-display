import { readdir, readFile, realpath, stat } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { parseEnv } from "node:util";
import {
  talentFileSchema,
  talentIdSchema,
  type Talent,
} from "@dm-display/shared";
import { cmp, errMsg, isRuleFile as isJson } from "./rules-scanner.ts";

export type ValidateTalentResult =
  | { ok: true; talents: Talent[]; filePath: string }
  | { ok: false; errors: string[] };

const fail = (...errors: string[]) => ({ ok: false as const, errors });
const fmtIssue = (i: { path: PropertyKey[]; message: string }) =>
  i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message;
const canon = (p: string) => realpath(p).catch(() => resolve(p));

async function resolveTalentsDir(
  p: string,
  opts?: { talentsDir?: string; envFile?: string },
): Promise<string | undefined> {
  if (opts?.talentsDir) return resolve(opts.talentsDir);
  const par = dirname(p);
  const low = basename(par).toLowerCase();
  if (low === "talents") return par;
  const gp = dirname(par);
  if (low === "custom" && basename(gp).toLowerCase() === "talents") return gp;
  const envDir = process.env.DATA_DIR?.trim();
  if (envDir) return resolve(envDir, "talents");
  const envPath = opts?.envFile ?? resolve(".env");
  const val = await readFile(envPath, "utf8")
    .then((t) => parseEnv(t).DATA_DIR?.trim())
    .catch(() => "");
  return val ? resolve(dirname(envPath), val, "talents") : undefined;
}

async function collectPeerIds(tDir: string, selfPath: string) {
  const peers = new Map<string, string>();
  const self = await canon(selfPath);
  const scan = async (dir: string, pre: string) => {
    const es = await readdir(dir, { withFileTypes: true }).catch(() => []);
    const files = es
      .filter(isJson)
      .map((e) => e.name)
      .sort(cmp);
    for (const f of files) {
      const full = join(dir, f);
      if ((await canon(full)) === self) continue;
      const raw: unknown = await readFile(full, "utf8")
        .then(JSON.parse)
        .catch(() => null);
      if (!Array.isArray(raw)) continue;
      for (const item of raw) {
        if (!item || typeof item !== "object" || !("id" in item)) continue;
        const p = talentIdSchema.safeParse(item.id);
        if (p.success && !peers.has(p.data)) peers.set(p.data, pre + f);
      }
    }
    return es;
  };
  const top = await scan(tDir, "");
  const cus = top
    .filter((e) => e.isDirectory() && e.name.toLowerCase() === "custom")
    .map((e) => e.name)
    .sort(cmp)[0];
  if (cus) await scan(join(tDir, cus), "custom/");
  return peers;
}

export async function validateTalentFile(
  filePath: string,
  opts?: { talentsDir?: string; envFile?: string },
): Promise<ValidateTalentResult> {
  const resolved = resolve(filePath);
  let text: string;
  try {
    if (!(await stat(resolved)).isFile())
      return fail(`Not a file: ${resolved}`);
    text = await readFile(resolved, "utf8");
  } catch (e) {
    const miss = (e as NodeJS.ErrnoException).code === "ENOENT";
    return fail(
      miss ? `File not found: ${resolved}` : `Cannot read file: ${errMsg(e)}`,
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
  const tDir = await resolveTalentsDir(resolved, opts);
  const peers = tDir
    ? await collectPeerIds(tDir, resolved)
    : new Map<string, string>();
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const { id } of parsed.data) {
    if (seen.has(id)) errors.push(`Duplicate talent id "${id}" within file`);
    else {
      seen.add(id);
      const peer = peers.get(id);
      if (peer)
        errors.push(`Duplicate talent id "${id}" already defined in ${peer}`);
    }
  }
  return errors.length
    ? fail(...errors)
    : { ok: true, talents: parsed.data, filePath: resolved };
}
