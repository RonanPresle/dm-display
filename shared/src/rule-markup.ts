export type RuleReference = {
  type: string;
  id: string;
  display?: string;
  raw: string;
};

export type RuleMarkupSegment =
  | { kind: "text"; text: string }
  | ({ kind: "ref" } & RuleReference);

export function parseRuleMarkup(input: string): RuleMarkupSegment[] {
  return input ? [{ kind: "text", text: input }] : [];
}
