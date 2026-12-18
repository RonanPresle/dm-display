import { describe, expect, it } from "vitest";
import {
  illustrationTranslatables,
  npcTranslatables,
  ruleTranslatables,
  skillTranslatables,
  talentTranslatables,
  translationReport,
} from "./translation-coverage.ts";

type Rules = Parameters<typeof ruleTranslatables>[0];
const noRules: Rules = { states: [], qualities: [], criticalInjuries: [] };
const rulesReport = (rules: Partial<Rules>) =>
  translationReport(
    ruleTranslatables({ ...noRules, ...rules }, "common/rules"),
  );

describe("translationReport", () => {
  it("lists French text with no English, per file, item and field", () => {
    const report = rulesReport({
      states: [
        { id: "prone", name: "Couché", description: { fr: "Au sol." } },
        {
          id: "staggered",
          name: { fr: "Chancelant", en: "Staggered" },
          description: { en: "No actions." },
        },
      ],
    });
    expect(report.missing).toEqual([
      {
        resource: "rules",
        file: "common/rules/states.json",
        name: "Couché",
        fields: [
          { path: "prone.name", fr: "Couché" },
          { path: "prone.description", fr: "Au sol." },
        ],
      },
    ]);
    expect(report.coverage).toContainEqual({
      resource: "rules",
      translated: 1,
      total: 3,
    });
    expect(report.complete).toBe(false);
  });

  it("names critical injuries by range and talents by their file", () => {
    const both = { fr: "Égratignure", en: "Minor Nick" };
    const talent = {
      tier: 1,
      activation: "passive",
      ranked: false,
      description: "Ignore la riposte.",
    } as const;
    const report = translationReport([
      ...ruleTranslatables(
        {
          ...noRules,
          criticalInjuries: [
            { min: 1, max: 5, name: both, description: both },
            { min: 6, name: "Mort", description: { en: "Dead." } },
          ],
        },
        "common/rules",
      ),
      ...talentTranslatables(
        [
          { ...talent, id: "iron-stance", name: "Posture de fer" },
          { ...talent, id: "quick-step", name: { en: "Quick Step" } },
        ],
        (id) => `common/talents/${id === "quick-step" ? "custom/" : ""}a.json`,
      ),
    ]);
    expect(report.missing).toEqual([
      {
        resource: "rules",
        file: "common/rules/critical-injuries.json",
        name: "Mort",
        fields: [{ path: "6+.name", fr: "Mort" }],
      },
      {
        resource: "talents",
        file: "common/talents/a.json",
        name: "Posture de fer",
        fields: [
          { path: "iron-stance.name", fr: "Posture de fer" },
          { path: "iron-stance.description", fr: "Ignore la riposte." },
        ],
      },
      {
        resource: "talents",
        file: "common/talents/custom/a.json",
        name: "Quick Step",
        fields: [{ path: "quick-step.description", fr: "Ignore la riposte." }],
      },
    ]);
    expect(report.coverage).toEqual([
      { resource: "talents", translated: 0, total: 3 },
      { resource: "rules", translated: 2, total: 3 },
      { resource: "skills", translated: 0, total: 0 },
      { resource: "npcs", translated: 0, total: 0 },
      { resource: "illustrations", translated: 0, total: 0 },
    ]);
  });

  it("counts Skill names and descriptions, in common/skills.json", () => {
    const report = translationReport(
      skillTranslatables(
        [
          {
            id: "stealth",
            name: "Discrétion",
            characteristic: "agility",
            description: "Passer inaperçu.",
          },
          {
            id: "cool",
            name: { fr: "Calme", en: "Cool" },
            characteristic: "presence",
            description: { fr: "Garder son calme.", en: "Stay calm." },
          },
        ],
        "common/skills.json",
      ),
    );
    expect(report.missing).toEqual([
      {
        resource: "skills",
        file: "common/skills.json",
        name: "Discrétion",
        fields: [
          { path: "stealth.name", fr: "Discrétion" },
          { path: "stealth.description", fr: "Passer inaperçu." },
        ],
      },
    ]);
    expect(report.coverage).toContainEqual({
      resource: "skills",
      translated: 2,
      total: 4,
    });
  });

  it("is complete when every French text has English", () => {
    const text = { fr: "Couché", en: "Prone" };
    const report = rulesReport({
      qualities: [{ id: "prone", name: text, description: text }],
    });
    expect(report).toEqual({
      complete: true,
      coverage: [
        { resource: "talents", translated: 0, total: 0 },
        { resource: "rules", translated: 2, total: 2 },
        { resource: "skills", translated: 0, total: 0 },
        { resource: "npcs", translated: 0, total: 0 },
        { resource: "illustrations", translated: 0, total: 0 },
      ],
      missing: [],
    });
  });

  it("covers an NPC's name, abilities, weapons, equipment, notes and talent notes", () => {
    const en = (fr: string) => ({ fr, en: `${fr} (en)` });
    const npc = {
      name: "Garde",
      abilities: [{ name: en("Mur"), description: "Boucliers" }],
      weapons: [{ name: "Épée" }, { name: en("Lance") }],
      equipment: ["Cor", en("Corde")],
      notes: "Fuit",
      talents: [{ note: "Oui" }, {}],
    };
    const report = translationReport(
      npcTranslatables([npc], (n) => `worlds/w/npcs/${n.name}.json`),
    );
    expect(report.missing).toEqual([
      {
        resource: "npcs",
        file: "worlds/w/npcs/Garde.json",
        name: "Garde",
        fields: [
          { path: "name", fr: "Garde" },
          { path: "abilities.0.description", fr: "Boucliers" },
          { path: "weapons.0.name", fr: "Épée" },
          { path: "equipment.0", fr: "Cor" },
          { path: "notes", fr: "Fuit" },
          { path: "talents.0.note", fr: "Oui" },
        ],
      },
    ]);
    expect(report.coverage).toContainEqual({
      resource: "npcs",
      translated: 3,
      total: 9,
    });
  });

  it("counts Illustration titles, in the catalog each is written in", () => {
    const report = translationReport(
      illustrationTranslatables([
        {
          id: "tavern",
          title: "La taverne",
          catalog: "common/illustrations.json",
        },
        {
          id: "tale",
          title: { fr: "Un conte", en: "A tale" },
          catalog: "worlds/w/illustrations.json",
        },
      ]),
    );
    expect(report.missing).toEqual([
      {
        resource: "illustrations",
        file: "common/illustrations.json",
        name: "La taverne",
        fields: [{ path: "tavern.title", fr: "La taverne" }],
      },
    ]);
    expect(report.coverage).toContainEqual({
      resource: "illustrations",
      translated: 1,
      total: 2,
    });
  });
});
