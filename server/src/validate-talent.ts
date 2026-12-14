import { readdir, readFile, realpath, stat } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import type { Talent } from "@dm-display/shared";
import { talentFileSchema, talentIdSchema } from "@dm-display/shared";
import { errCode, errMsg } from "./errors.ts";
import { cmp, isJsonFile as isJson } from "./dir-entries.ts";
import { TALENTS_DIR } from "./layout.ts";

export type ValidateTalentResult =
  | { ok: true; talents: Talent[]; filePath: string }
  | { ok: false; errors: string[] };
type Opts = { talentsDir?: string; envFile?: string };
const fail = (...errors: string[]) => ({ ok: false as const, errors });
const fmtIssue = (i: { path: PropertyKey[]; message: string }) =>
  i.path.length ? `${i.path.map(String).join(".")}: ${i.message}` : i.message;
const canon = (p: string) => realpath(p).catch(() => resolve(p));
const names = (es: { name: string }[]) => es.map((e) => e.name).sort(cmp);
const readTxt = (p: string) => readFile(p, "utf8");
const readJson = (p: string): Promise<unknown> =>
  readTxt(p)
    .then(JSON.parse)
    .catch(() => 0);
async function resolveTalentsDir(p: string, o?: Opts) {
  if (o?.talentsDir) return resolve(o.talentsDir);
  const d1 = dirname(p);
  const low = basename(d1).toLowerCase();
  if (low === "talents") return d1;
  if (low === "custom" && basename(dirname(d1)).toLowerCase() === "talents")
    return dirname(d1);
  const dd = process.env.DATA_DIR?.trim();
  const ef = o?.envFile ?? resolve(".env");
  const v = dd || parseEnv(await readTxt(ef).catch(() => "")).DATA_DIR?.trim();
  return v ? resolve(dd ? "." : dirname(ef), v, TALENTS_DIR) : undefined;
}
const entriesOf = (raw: unknown): unknown[] =>
  raw &&
  typeof raw === "object" &&
  "entries" in raw &&
  Array.isArray(raw.entries)
    ? raw.entries
    : [];
async function collectPeerIds(tDir: string, selfPath: string) {
  const peers = new Map<string, string>();
  const self = await canon(selfPath);
  const scan = async (dir: string, pre: string) => {
    const es = await readdir(dir, { withFileTypes: true }).catch(() => []);
    for (const f of names(es.filter(isJson))) {
      const full = join(dir, f);
      if ((await canon(full)) === self) continue;
      const raw = await readJson(full);
      for (const x of entriesOf(raw)) {
        const id = x && typeof x === "object" && "id" in x ? x.id : undefined;
        const p = talentIdSchema.safeParse(id);
        if (p.success && !peers.has(p.data)) peers.set(p.data, pre + f);
      }
    }
    return es;
  };
  const top = await scan(tDir, "");
  const cus = names(
    top.filter((e) => e.isDirectory() && /^custom$/i.test(e.name)),
  )[0];
  if (cus) await scan(join(tDir, cus), "custom/");
  return peers;
}
export async function validateTalentFile(filePath: string, opts?: Opts) {
  const r = resolve(filePath);
  let raw: unknown;
  try {
    if (!(await stat(r)).isFile()) return fail(`Not a file: ${r}`);
    raw = JSON.parse(await readTxt(r));
  } catch (e) {
    if (e instanceof SyntaxError) return fail(`Invalid JSON: ${errMsg(e)}`);
    const m = errCode(e) === "ENOENT";
    return fail(m ? `File not found: ${r}` : `Cannot read file: ${errMsg(e)}`);
  }
  if (Array.isArray(raw))
    return fail(
      'A top-level array is the old format: wrap it as { "entries": [...] }',
    );
  const parsed = talentFileSchema.safeParse(raw);
  if (!parsed.success) return fail(...parsed.error.issues.map(fmtIssue));
  const tDir = await resolveTalentsDir(r, opts);
  const peers = tDir ? await collectPeerIds(tDir, r) : new Map();
  const errs: string[] = [];
  const seen = new Set<string>();
  for (const { id } of parsed.data.entries) {
    const p = peers.get(id);
    const d = seen.has(id) ? "within file" : p && `already defined in ${p}`;
    if (d) errs.push(`Duplicate talent id "${id}" ${d}`);
    seen.add(id);
  }
  if (errs.length) return fail(...errs);
  return { ok: true as const, talents: parsed.data.entries, filePath: r };
}
export async function runCli(argv: string[]): Promise<number> {
  const target = argv.length === 1 ? argv[0]?.trim() : "";
  const res = target
    ? await validateTalentFile(target)
    : fail("Usage: pnpm validate:talent <path>");
  if (res.ok) {
    console.log(`Valid talents (${res.talents.length}): ${res.filePath}`);
    return 0;
  }
  for (const err of res.errors) console.error(err);
  return 1;
}
const arg1 = process.argv[1];
if (arg1 && resolve(arg1) === fileURLToPath(import.meta.url))
  void runCli(process.argv.slice(2)).then(
    (code) => (process.exitCode = code),
    (err: unknown) => {
      console.error(err);
      process.exitCode = 1;
    },
  );
