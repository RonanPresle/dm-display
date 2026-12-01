import { describe, expect, it } from "vitest";
import {
  apiDataResponseSchema,
  localizedTalentTextSchema,
  talentActivationSchema,
  talentFileSchema,
  talentIdSchema,
  talentRecordSchema,
  talentSchema,
} from "./index.ts";

const fr = { name: "Endurci", description: "Augmente le seuil de blessures." };
const en = { name: "Toughened", description: "Increase wound threshold." };
const base = {
  id: "toughened",
  tier: 1,
  activation: "passive" as const,
  ranked: true,
};
const talent = { ...base, fr, en };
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

  it("parses and trims localized talent text", () => {
    expect(
      localizedTalentTextSchema.parse({
        name: " Endurci ",
        description: " Augmente le seuil de blessures. ",
      }),
    ).toEqual(fr);
  });

  it("rejects blank or missing localized talent text fields", () => {
    expect(ok(localizedTalentTextSchema, { ...fr, name: "   " })).toBe(false);
    expect(ok(localizedTalentTextSchema, { ...fr, description: "  " })).toBe(
      false,
    );
    expect(ok(localizedTalentTextSchema, { name: "Endurci" })).toBe(false);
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

  it("accepts FR-only and EN-only talents", () => {
    expect(talentSchema.parse({ ...base, fr })).toEqual({ ...base, fr });
    expect(talentSchema.parse({ ...base, en })).toEqual({ ...base, en });
  });

  it("rejects a talent missing both fr and en", () => {
    const res = talentSchema.safeParse(base);
    expect(res.success).toBe(false);
    expect(res.error?.issues[0]?.message).toMatch(/fr|en/i);
  });

  it("rejects invalid tier, activation, id, or blank source", () => {
    for (const tier of [0, 6, 1.5])
      expect(ok(talentSchema, { ...talent, tier })).toBe(false);
    expect(ok(talentSchema, { ...talent, activation: "instant" })).toBe(false);
    expect(ok(talentSchema, { ...talent, id: "bad id" })).toBe(false);
    expect(ok(talentSchema, { ...talent, source: "   " })).toBe(false);
  });

  it("parses talent arrays and rejects non-arrays in talentFileSchema", () => {
    expect(talentFileSchema.parse([talent])).toEqual([talent]);
    expect(ok(talentFileSchema, { talents: [talent] })).toBe(false);
    expect(ok(talentFileSchema, talent)).toBe(false);
  });

  it("requires boolean isCustom and locale in talentRecordSchema without changing talentSchema", () => {
    expect(talentSchema.parse(talent)).toEqual(talent);
    expect(talentRecordSchema.parse({ ...talent, isCustom: true })).toEqual({
      ...talent,
      isCustom: true,
    });
    expect(ok(talentRecordSchema, talent)).toBe(false);
    expect(ok(talentRecordSchema, { ...base, isCustom: false })).toBe(false);
  });

  it("requires valid talent records with isCustom in apiDataResponseSchema", () => {
    const api = { worlds: [], npcs: [], rules: {}, warnings: [] };
    const withTalents = { ...api, talents: [{ ...talent, isCustom: false }] };
    expect(apiDataResponseSchema.parse(withTalents)).toEqual(withTalents);
    expect(ok(apiDataResponseSchema, { ...api, talents: [talent] })).toBe(
      false,
    );
    expect(ok(apiDataResponseSchema, api)).toBe(false);
  });
});
