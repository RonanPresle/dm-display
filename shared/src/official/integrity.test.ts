import { describe, expect, it } from "vitest";
import { bothTexts, type FreeText } from "../free-text.ts";
import { extractRuleRefs } from "../remark-references.ts";
import { OFFICIAL_BOOKS, OFFICIAL_CONTENT } from "./index.ts";
import { bilingualTextSchema } from "./types.ts";

type Entry = { id: string; source: string } & Record<string, unknown>;

/** The free texts of an entry: every field holding `{ fr, en }`. */
const textsOf = (e: Entry): [string, FreeText][] =>
  Object.entries(e).flatMap(([k, v]) =>
    typeof v === "object" && v !== null && "fr" in v && "en" in v
      ? [[k, v as FreeText]]
      : [],
  );

const kinds = Object.entries(OFFICIAL_CONTENT) as [string, readonly Entry[]][];
const ids = (kind: string) =>
  new Set(
    OFFICIAL_CONTENT[kind as keyof typeof OFFICIAL_CONTENT]?.map((e) => e.id),
  );

describe.each(kinds)("Official %s", (kind, entries) => {
  it("has unique ids", () => {
    const all = entries.map((e) => e.id);
    expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([]);
  });

  it("names an Official book on every entry", () => {
    const bad = entries.filter(
      (e) => !(OFFICIAL_BOOKS as readonly string[]).includes(e.source),
    );
    expect(bad.map((e) => e.id)).toEqual([]);
  });

  it("writes every text in French and English", () => {
    const bad = entries.flatMap((e) =>
      textsOf(e)
        .filter(([, t]) => !bilingualTextSchema.safeParse(t).success)
        .map(([k]) => `${e.id}.${k}`),
    );
    expect(bad).toEqual([]);
  });

  it("resolves every Reference in its texts", () => {
    const bad = entries.flatMap((e) =>
      textsOf(e).flatMap(([k, t]) =>
        bothTexts(t)
          .flatMap(extractRuleRefs)
          .filter((r) => !ids(r.type).has(r.id))
          .map((r) => `${e.id}.${k}: ${r.raw}`),
      ),
    );
    expect(bad).toEqual([]);
  });

  it(`covers kind ${kind} with at least one entry`, () => {
    expect(entries.length).toBeGreaterThan(0);
  });
});
