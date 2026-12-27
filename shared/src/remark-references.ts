import type { PhrasingContent, Root, Text } from "mdast";
import { findAndReplace } from "mdast-util-find-and-replace";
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

/**
 * Turns the References of Markdown text into `reference` nodes. Code spans and
 * blocks hold no text nodes, so what they quote stays as written.
 */
export const remarkReferences: Plugin<[], Root> = () => (tree) => {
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
