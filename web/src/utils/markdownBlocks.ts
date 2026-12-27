/** The blocks of a Markdown document, on top of the textarea helpers. */
import { CATALOGS } from "../i18n/catalog";
import { HAS_PREFIX, lineAt, type LinePrefix } from "./markdownEdit";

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

const isLineKind = (kind: string): kind is LineKind => kind in LINE_PREFIXES;

export const LINE_KINDS: readonly LineKind[] =
  Object.keys(LINE_PREFIXES).filter(isLineKind);

/** The kind of the line holding `position`. */
export function lineKind(text: string, position: number): LineKind {
  const { start, end } = lineAt(text, position);
  const line = text.slice(start, end);
  const kind = LINE_KINDS.find((k) => {
    const prefix = LINE_PREFIXES[k];
    return prefix !== null && HAS_PREFIX[prefix].test(line);
  });
  return kind ?? "p";
}

const NUMERALS = "I II III IV V VI VII VIII IX X".split(" ");

/** What each catalog's act block writes before the numeral. */
const actHeadings = Object.values(CATALOGS).map(
  ({ markdownField }) => markdownField.document.actBlock("\0").split("\0")[0],
);

/** The number of the act that follows those `text` already heads. */
export function nextActNumeral(text: string): string {
  const acts = text
    .split("\n")
    .filter((line) =>
      actHeadings.some((heading) => heading && line.startsWith(heading)),
    ).length;
  return NUMERALS[acts] ?? String(acts + 1);
}
