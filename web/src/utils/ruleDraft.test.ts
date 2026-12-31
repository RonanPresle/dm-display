import type { RuleEntry, SkillEntry } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { fakeApi } from "../test/fakeApi";
import { newRuleAccess, ruleAccess, ruleDraft } from "./ruleDraft";

const SNEAK: SkillEntry = {
  id: "stealth",
  name: { fr: "Discrétion", en: "Stealth" },
  characteristic: "agility",
  description: { fr: "Se cacher.", en: "Hide." },
  source: "core",
};

describe("newRuleAccess", () => {
  it("duplicates a Skill under the names of a Custom copy, without its source", async () => {
    const api = fakeApi();
    const access = newRuleAccess("skills", SNEAK);
    await access.create(access.draft, api.fetch).catch(() => {});
    expect(api.writes).toEqual([
      {
        url: "/api/skills",
        method: "POST",
        ifMatch: null,
        body: {
          name: { fr: "Discrétion (maison)", en: "Stealth (homebrew)" },
          description: { fr: "Se cacher.", en: "Hide." },
          characteristic: "agility",
        },
      },
    ]);
  });

  it("sends a new state without a characteristic", async () => {
    const api = fakeApi();
    const access = newRuleAccess("states", null);
    await access
      .create({ ...access.draft, nameFr: "Sonné" }, api.fetch)
      .catch(() => {});
    expect(api.writes[0]?.url).toBe("/api/states");
    expect(api.writes[0]?.body).toEqual({
      name: { fr: "Sonné", en: "" },
      description: { fr: "", en: "" },
    });
  });
});

describe("ruleAccess", () => {
  it("replaces a quality over the version it was opened with", async () => {
    const api = fakeApi();
    const quality: RuleEntry = { id: "sharp", name: "Aigu", description: "x" };
    const draft = { ...ruleDraft(quality), descriptionEn: "Sharp." };
    await ruleAccess("qualities", "sharp")
      .replace(draft, quality, '"v1"', api.fetch)
      .catch(() => {});
    expect(api.writes).toEqual([
      {
        url: "/api/qualities/sharp",
        method: "PUT",
        ifMatch: '"v1"',
        body: {
          id: "sharp",
          name: { fr: "Aigu", en: "" },
          description: { fr: "x", en: "Sharp." },
        },
      },
    ]);
  });
});
