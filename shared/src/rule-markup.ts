import { bothTexts } from "./free-text.ts";
import type { Npc } from "./npc-schema.ts";
import type { Talent } from "./talent-schema.ts";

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

const TOKEN_RE =
  /\[\[([a-zA-Z0-9][a-zA-Z0-9_-]*):([a-zA-Z0-9][a-zA-Z0-9_-]*)(?:\|([^[\]|]+))?\]\]/g;

export function parseRuleMarkup(input: string): RuleMarkupSegment[] {
  const segments: RuleMarkupSegment[] = [];
  let cursor = 0;
  for (const match of input.matchAll(TOKEN_RE)) {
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

export function extractRuleRefs(input: string): RuleReference[] {
  const refs: RuleReference[] = [];
  for (const s of parseRuleMarkup(input)) {
    if (s.kind !== "ref") continue;
    const ref: RuleReference = { type: s.type, id: s.id, raw: s.raw };
    if (s.display !== undefined) ref.display = s.display;
    refs.push(ref);
  }
  return refs;
}

export const extractNpcRuleRefs = (npc: Npc): RuleReference[] =>
  [
    ...npc.talents.flatMap((t) => (t.note === undefined ? [] : [t.note])),
    ...npc.abilities.flatMap((a) => [a.name, a.description]),
    ...npc.equipment,
    ...(npc.notes === undefined ? [] : [npc.notes]),
  ].flatMap((t) => bothTexts(t).flatMap(extractRuleRefs));

export const extractTalentRuleRefs = ({
  description,
}: Pick<Talent, "description">) =>
  bothTexts(description).flatMap(extractRuleRefs);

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
