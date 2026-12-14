import { describe, expect, it } from "vitest";
import {
  apiTalentsResponseSchema,
  talentActivationSchema,
  talentFileSchema,
  talentIdSchema,
  talentRecordSchema,
  talentSchema,
} from "./index.ts";

const base = {
  id: "toughened",
  tier: 1,
  activation: "passive" as const,
  ranked: true,
};
const talent = {
  ...base,
  name: { fr: "Endurci", en: "Toughened" },
  description: "Augmente le seuil de blessures.",
};
const ok = (
  s: { safeParse: (v: unknown) => { success: boolean } },
  v: unknown,
) => s.safeParse(v).success;

describe("talent schemas", () => {
  it("trims and normalizes valid talent ids to lowercase", () => {
    expect(talentIdSchema.parse("  Toughened_1-A  ")).toBe("toughened_1-a");
  });

  it("rejects empty, spaced, punctuated, or unsafe talent id slugs", () => {
    const bad = ["", "   ", "a b", ..."a:b a/b .. -a _a".split(" ")];
    for (const s of bad) expect(ok(talentIdSchema, s)).toBe(false);
  });

  it("accepts the five Genesys activation values and rejects others", () => {
    const valid = [
      "passive",
      "active-action",
      "active-maneuver",
      "active-incidental",
      "active-incidental-out-of-turn",
    ];
    for (const a of valid) expect(talentActivationSchema.parse(a)).toBe(a);
    expect(ok(talentActivationSchema, "active")).toBe(false);
    expect(ok(talentActivationSchema, "Passive")).toBe(false);
  });

  it("parses a valid bilingual talent with and without source and normalizes id", () => {
    expect(talentSchema.parse({ ...talent, id: "  Toughened  " })).toEqual(
      talent,
    );
    expect(talentSchema.parse({ ...talent, source: "  CRB p.73  " })).toEqual({
      ...talent,
      source: "CRB p.73",
    });
  });

  it("accepts plain-string and English-only name and description", () => {
    const plain = { ...base, name: " Endurci ", description: "Seuil +1." };
    expect(talentSchema.parse(plain)).toEqual({ ...plain, name: "Endurci" });
    const en = { ...base, name: { en: "Grit" }, description: { en: "Tough." } };
    expect(talentSchema.parse(en)).toEqual(en);
  });

  it("rejects a talent without name or description text", () => {
    expect(ok(talentSchema, base)).toBe(false);
    expect(ok(talentSchema, { ...talent, name: {} })).toBe(false);
    expect(ok(talentSchema, { ...talent, description: "  " })).toBe(false);
  });

  it("rejects invalid tier, activation, id, or blank source", () => {
    for (const tier of [0, 6, 1.5])
      expect(ok(talentSchema, { ...talent, tier })).toBe(false);
    expect(ok(talentSchema, { ...talent, activation: "instant" })).toBe(false);
    expect(ok(talentSchema, { ...talent, id: "bad id" })).toBe(false);
    expect(ok(talentSchema, { ...talent, source: "   " })).toBe(false);
  });

  it("parses { $schema, entries } and rejects arrays in talentFileSchema", () => {
    const file = { $schema: "talents.schema.json", entries: [talent] };
    expect(talentFileSchema.parse(file)).toEqual(file);
    expect(ok(talentFileSchema, [talent])).toBe(false);
    expect(ok(talentFileSchema, { talents: [talent] })).toBe(false);
  });

  it("requires boolean isCustom and text in talentRecordSchema without changing talentSchema", () => {
    expect(talentSchema.parse(talent)).toEqual(talent);
    expect(talentRecordSchema.parse({ ...talent, isCustom: true })).toEqual({
      ...talent,
      isCustom: true,
    });
    expect(ok(talentRecordSchema, talent)).toBe(false);
    expect(ok(talentRecordSchema, { ...base, isCustom: false })).toBe(false);
  });

  it("requires valid talent records with isCustom in apiTalentsResponseSchema", () => {
    const api = { warnings: [] };
    const withTalents = { ...api, talents: [{ ...talent, isCustom: false }] };
    expect(apiTalentsResponseSchema.parse(withTalents)).toEqual(withTalents);
    expect(ok(apiTalentsResponseSchema, { ...api, talents: [talent] })).toBe(
      false,
    );
    expect(ok(apiTalentsResponseSchema, api)).toBe(false);
  });
});
