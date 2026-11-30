export type RuleReference = {
  type: string;
  id: string;
  display?: string;
  raw: string;
};

export type RuleMarkupSegment =
  | { kind: "text"; text: string }
  | ({ kind: "ref" } & RuleReference);

const TOKEN_RE =
  /\[\[([a-zA-Z0-9][a-zA-Z0-9_-]*):([a-zA-Z0-9][a-zA-Z0-9_-]*)\]\]/g;

export function parseRuleMarkup(input: string): RuleMarkupSegment[] {
  const segments: RuleMarkupSegment[] = [];
  let cursor = 0;
  for (const match of input.matchAll(TOKEN_RE)) {
    const index = match.index;
    const [raw, type, id] = match;
    if (index > cursor) {
      segments.push({ kind: "text", text: input.slice(cursor, index) });
    }
    segments.push({
      kind: "ref",
      type: type!.toLowerCase(),
      id: id!.toLowerCase(),
      raw,
    });
    cursor = index + raw.length;
  }
  if (cursor < input.length) {
    segments.push({ kind: "text", text: input.slice(cursor) });
  }
  return segments;
}
