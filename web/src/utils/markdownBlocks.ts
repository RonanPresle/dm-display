/** The blocks of a Markdown document, on top of the textarea helpers. */
import type { LinePrefix } from "./markdownEdit";

/** What a line reads as. */
export type LineKind = "p" | "h1" | "h2" | "h3" | "li" | "quote";

export const LINE_PREFIXES: Record<LineKind, LinePrefix | null> = {
  p: null,
  h1: "# ",
  h2: "## ",
  h3: "### ",
  li: "- ",
  quote: "> ",
};

export const LINE_KINDS: readonly LineKind[] = [
  "p",
  "h1",
  "h2",
  "h3",
  "li",
  "quote",
];

const KINDS: readonly [LineKind, RegExp][] = [
  ["h1", /^# /],
  ["h2", /^## /],
  ["h3", /^### /],
  ["li", /^\s*[-*] /],
  ["quote", /^>/],
];

/** The kind of the line holding `position`. */
export function lineKind(text: string, position: number): LineKind {
  const start = text.slice(0, position).lastIndexOf("\n") + 1;
  const line = text.slice(start).split("\n")[0] ?? "";
  return KINDS.find(([, pattern]) => pattern.test(line))?.[0] ?? "p";
}

const NUMERALS = "I II III IV V VI VII VIII IX X".split(" ");

/** The number of the act that follows those `text` already heads. */
export function nextActNumeral(text: string): string {
  const acts = text.match(/^### (Acte|Act) /gm)?.length ?? 0;
  return NUMERALS[acts] ?? String(acts + 1);
}
