/** What the `/` menu of a Markdown document offers and writes. */
import type { Catalog } from "../i18n/catalog";
import { LINE_PREFIXES, nextActNumeral } from "./markdownBlocks";
import {
  insertBlock,
  toggleLinePrefix,
  type Edit,
  type Trigger,
} from "./markdownEdit";
import { normalizeForSearch } from "./textSearch";

export type BlockKind =
  "h2" | "h3" | "h1" | "li" | "quote" | "table" | "act" | "ref";

export type Block = { kind: BlockKind; label: string; hint: string };

/** The blocks whose name holds `query`, or whose kind starts with it. */
export function searchBlocks(query: string, tx: Catalog): Block[] {
  const t = tx.markdownField.document;
  const blocks: Block[] = [
    { kind: "h2", label: t.h2, hint: "##" },
    { kind: "h3", label: t.h3, hint: "###" },
    { kind: "h1", label: t.h1, hint: "#" },
    { kind: "li", label: t.li, hint: "-" },
    { kind: "quote", label: t.quote, hint: ">" },
    { kind: "table", label: t.table, hint: "| … |" },
    { kind: "act", label: t.act, hint: t.actHint },
    { kind: "ref", label: t.ref, hint: "[[ ]]" },
  ];
  const needle = normalizeForSearch(query);
  return blocks.filter(
    ({ kind, label }) =>
      normalizeForSearch(label).includes(needle) || kind.startsWith(needle),
  );
}

/**
 * Writes the block of `kind` in place of the typed `/query`, its words taken
 * from the catalog of the text's Language. A `ref` only removes it: the
 * Reference picker writes the rest.
 */
export function applyBlock(
  input: Edit,
  trigger: Trigger,
  kind: BlockKind,
  content: Catalog,
): Edit {
  const { start, end } = trigger;
  const text = input.text.slice(0, start) + input.text.slice(end);
  const stripped = { text, selection: { start, end: start } };
  const t = content.markdownField.document;
  if (kind === "ref") return stripped;
  if (kind === "table") return insertBlock(stripped, t.tableBlock);
  if (kind === "act") {
    return insertBlock(stripped, t.actBlock(nextActNumeral(text)));
  }
  return toggleLinePrefix(stripped, LINE_PREFIXES[kind]);
}
