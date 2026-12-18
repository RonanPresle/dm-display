import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { NpcPortrait } from "./NpcPortrait";

const NPC: NpcRecord = {
  ...npcSchema.parse({
    name: "City Guard",
    type: "minion",
    portrait: "guard.png",
    characteristics: {
      brawn: 3,
      agility: 2,
      intellect: 2,
      cunning: 2,
      willpower: 2,
      presence: 2,
    },
    soak: 4,
    woundThreshold: 5,
    defense: { melee: 1, ranged: 2 },
  }),
  id: "eldoria/city-guard",
  world: "eldoria",
  filename: "city-guard.json",
};

describe("NpcPortrait loading", () => {
  it.each([
    ["card", "lazy"],
    ["sheet", "eager"],
    ["reference", "eager"],
  ] as const)("the %s portrait loads %s and decodes async", (size, loading) => {
    render(
      <LanguageContext value="fr">
        <NpcPortrait npc={NPC} name="City Guard" size={size} />
      </LanguageContext>,
    );
    const img = screen.getByRole("img");
    expect(img).toHaveAttribute("loading", loading);
    expect(img).toHaveAttribute("decoding", "async");
  });
});
