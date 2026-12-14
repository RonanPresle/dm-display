import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ERROR_CODES } from "@dm-display/shared";
import { expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "../..");
// Where codes are listed and translated, not emitted.
const LISTS = [
  join("web", "src", "i18n", "catalog.ts"),
  join("shared", "src", "error-codes.ts"),
];

/** Source files outside tests and the catalog, where a code can be emitted. */
const sources = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "test" ? [] : sources(path);
    const isSource = /\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name);
    return isSource && !LISTS.includes(path) ? [path] : [];
  });

// A code nothing emits is a catalog string nobody sees and a translation
// someone must keep writing (CODING_STANDARDS 7).
it("every error code is emitted by the server, the shared schemas or the web app", () => {
  const text = ["server/src", "shared/src", "web/src"]
    .flatMap(sources)
    .map((path) => readFileSync(join(ROOT, path), "utf8"))
    .join("\n");
  const dead = Object.keys(ERROR_CODES).filter(
    (code) => !new RegExp(`["'\`]${code}["'\`]`).test(text),
  );
  expect(dead).toEqual([]);
});
