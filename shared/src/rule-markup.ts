import type { Npc } from "./npc-schema.ts";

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
  /\[\[([a-zA-Z0-9][a-zA-Z0-9_-]*):([a-zA-Z0-9][a-zA-Z0-9_-]*)(?:\|([^\[\]|]+))?\]\]/g;

export function parseRuleMarkup(input: string): RuleMarkupSegment[] {
  const segments: RuleMarkupSegment[] = [];
  let cursor = 0;
  for (const match of input.matchAll(TOKEN_RE)) {
    const index = match.index;
    const [raw, type, id, display] = match;
    if (display !== undefined && display.trim().length === 0) continue;
    if (index > cursor) {
      segments.push({ kind: "text", text: input.slice(cursor, index) });
    }
    const ref: RuleReference = {
      type: type!.toLowerCase(),
      id: id!.toLowerCase(),
      ...(display !== undefined ? { display } : {}),
      raw,
    };
    segments.push({ kind: "ref", ...ref });
    cursor = index + raw.length;
  }
  if (cursor < input.length) {
    segments.push({ kind: "text", text: input.slice(cursor) });
  }
  return segments;
}

export function extractRuleRefs(input: string): RuleReference[] {
  return parseRuleMarkup(input).flatMap((s) =>
    s.kind === "ref"
      ? [
          {
            type: s.type,
            id: s.id,
            ...(s.display !== undefined ? { display: s.display } : {}),
            raw: s.raw,
          },
        ]
      : [],
  );
}

export function extractNpcRuleRefs(npc: Npc): RuleReference[] {
  const texts = [
    ...npc.talents.flatMap((t) => [t.name, t.description]),
    ...npc.abilities.flatMap((a) => [a.name, a.description]),
    ...npc.weapons.flatMap((w) => w.qualities),
    ...npc.equipment,
    ...(npc.notes !== undefined ? [npc.notes] : []),
  ];
  return texts.flatMap(extractRuleRefs);
}
