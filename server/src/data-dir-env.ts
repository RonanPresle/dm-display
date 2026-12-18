import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { parseEnv } from "node:util";

/** DATA_DIR from the environment, else from `.env` in the working folder. */
export async function readDataDir(): Promise<string | undefined> {
  const env = process.env.DATA_DIR?.trim();
  if (env) return resolve(env);
  const envFile = resolve(".env");
  const text = await readFile(envFile, "utf8").catch(() => "");
  const v = parseEnv(text).DATA_DIR?.trim();
  return v ? resolve(dirname(envFile), v) : undefined;
}
