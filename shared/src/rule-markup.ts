/**
 * The markup types that name no rule file: Talents, and the Scenario's
 * references to NPCs and Illustrations (#264). No rule file can take them.
 */
export const RESERVED_MARKUP_TYPES = [
  "talents",
  "npcs",
  "illustrations",
] as const;

export type RuleReference = {
  type: string;
  id: string;
  display?: string;
  raw: string;
};

export type RuleMarkupSegment =
  { kind: "text"; text: string } | ({ kind: "ref" } & RuleReference);

/** The grammar of a Reference: type, id and optional label. */
export const REFERENCE_PATTERN =
  /\[\[([a-zA-Z0-9][a-zA-Z0-9_-]*):([a-zA-Z0-9][a-zA-Z0-9_-]*)(?:\|([^[\]|]+))?\]\]/g;

export function parseRuleMarkup(input: string): RuleMarkupSegment[] {
  const segments: RuleMarkupSegment[] = [];
  let cursor = 0;
  for (const match of input.matchAll(REFERENCE_PATTERN)) {
    const [raw, type, id, display] = match;
    if (type === undefined || id === undefined) continue;
    if (display !== undefined && !display.trim()) continue;
    if (match.index > cursor) {
      segments.push({ kind: "text", text: input.slice(cursor, match.index) });
    }
    const ref: RuleReference = {
      type: type.toLowerCase(),
      id: id.toLowerCase(),
      raw,
    };
    if (display !== undefined) ref.display = display;
    segments.push({ kind: "ref", ...ref });
    cursor = match.index + raw.length;
  }
  if (cursor < input.length) {
    segments.push({ kind: "text", text: input.slice(cursor) });
  }
  return segments;
}

export const renderRuleMarkupPlainText = (
  input: string,
  resolveName?: (type: string, id: string) => string | undefined,
): string =>
  parseRuleMarkup(input)
    .map((s) =>
      s.kind === "text"
        ? s.text
        : (s.display ?? resolveName?.(s.type, s.id) ?? s.id),
    )
    .join("");
