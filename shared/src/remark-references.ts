import type { PhrasingContent, Root, RootContent, Text } from "mdast";
import { findAndReplace } from "mdast-util-find-and-replace";
import { toString as textContent } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified, type Plugin } from "unified";
import { visit } from "unist-util-visit";
import { REFERENCE_PATTERN, type RuleReference } from "./rule-markup.ts";

/** A `[[type:id|label]]` of Markdown text; its children are its label or id. */
export interface MarkdownReference {
  type: "reference";
  ref: RuleReference;
  children: Text[];
  data: {
    hName: "span";
    hProperties: {
      dataRefType: string;
      dataRefId: string;
      dataRefLabel?: string;
    };
  };
}

declare module "mdast" {
  interface PhrasingContentMap {
    reference: MarkdownReference;
  }
  interface RootContentMap {
    reference: MarkdownReference;
  }
}

const toNode = (
  raw: string,
  rawType: string,
  rawId: string,
  display: string | undefined,
): PhrasingContent | false => {
  if (display !== undefined && !display.trim()) return false;
  const type = rawType.toLowerCase();
  const id = rawId.toLowerCase();
  const ref: RuleReference = { type, id, raw };
  const hProperties: MarkdownReference["data"]["hProperties"] = {
    dataRefType: type,
    dataRefId: id,
  };
  if (display !== undefined) {
    ref.display = display;
    hProperties.dataRefLabel = display;
  }
  return {
    type: "reference",
    ref,
    children: [{ type: "text", value: display ?? id }],
    data: { hName: "span", hProperties },
  };
};

/** `[[type:id|…` left open at the end of a text node, and what closes it. */
const UNCLOSED = /\[\[[a-z0-9][\w-]*:[a-z0-9][\w-]*\|[^[\]|]*$/i;
const CLOSING = /^[^[\]|]*\]\]/;
const WHOLE = new RegExp(`^${REFERENCE_PATTERN.source}$`);

const text = (value: string): Text[] =>
  value === "" ? [] : [{ type: "text", value }];

/**
 * Markup in a label (`[[a:b|*x*]]`) splits its Reference over sibling nodes:
 * joins the one opening at `children[from]`, its label stripped to plain text.
 */
function joinSplitReference(children: RootContent[], from: number): void {
  const first = children[from];
  if (first?.type !== "text") return;
  const opening = UNCLOSED.exec(first.value);
  if (opening === null) return;
  const to = children.findIndex(
    (c, i) => i > from && c.type === "text" && c.value.includes("]]"),
  );
  const last = children[to];
  if (last?.type !== "text") return;
  const closing = CLOSING.exec(last.value)?.[0];
  if (closing === undefined) return;
  const label = textContent(children.slice(from + 1, to));
  const whole = WHOLE.exec(opening[0] + label + closing);
  if (whole === null) return;
  const [raw, type = "", id = "", display] = whole;
  const reference = toNode(raw, type, id, display);
  if (reference === false) return;
  children.splice(
    from,
    to - from + 1,
    ...text(first.value.slice(0, opening.index)),
    reference,
    ...text(last.value.slice(closing.length)),
  );
}

/**
 * Turns the References of Markdown text into `reference` nodes. Code spans and
 * blocks hold no text nodes, so what they quote stays as written.
 */
export const remarkReferences: Plugin<[], Root> = () => (tree) => {
  visit(tree, (node) => {
    if (!("children" in node)) return;
    // The length shrinks as References are joined.
    for (let i = 0; i < node.children.length; i++)
      joinSplitReference(node.children, i);
  });
  findAndReplace(tree, [REFERENCE_PATTERN, toNode]);
};

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkReferences);

/** The References a reader of the Markdown `input` sees, in order. */
export function extractRuleRefs(input: string): RuleReference[] {
  // Every Reference needs a bracket; most game texts have none.
  if (!input.includes("[")) return [];
  const refs: RuleReference[] = [];
  visit(processor.runSync(processor.parse(input)), "reference", (node) => {
    refs.push(node.ref);
  });
  return refs;
}
