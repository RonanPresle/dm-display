import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { NpcSheetPanel } from "./NpcSheetPanel";

const NPC: NpcRecord = {
  ...npcSchema.parse({
    name: { fr: "Garde", en: "Guard" },
    type: "rival",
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
    strainThreshold: 7,
    defense: { melee: 1, ranged: 2 },
    notes: "Watches the gate.",
  }),
  id: "eldoria/guard",
  world: "eldoria",
  filename: "guard.json",
};

describe("NpcSheetPanel", () => {
  it("shows the prompt in the chosen Language when nothing is selected", () => {
    const { rerender } = render(<NpcSheetPanel npc={undefined} />);
    expect(
      screen.getByText("Sélectionnez un PNJ pour afficher sa fiche."),
    ).toBeVisible();
    rerender(
      <LanguageContext value="en">
        <NpcSheetPanel npc={undefined} />
      </LanguageContext>,
    );
    expect(
      screen.getByText("Select an NPC to show their sheet."),
    ).toBeVisible();
  });

  it("shows the PNJ header over the sheet", () => {
    render(<NpcSheetPanel npc={NPC} />);
    const heading = screen.getByRole("heading", { level: 3 });
    expect(heading).toHaveTextContent("Garde");
    expect(heading).toHaveTextContent("Rival");
    expect(heading).toHaveTextContent("eldoria");
    for (const stat of [
      "Encaissement 4",
      "Blessures 5",
      "Stress 7",
      "Défense 1/2",
    ])
      expect(screen.getByText(stat)).toBeVisible();
    expect(screen.getByRole("img", { name: /Garde/ })).toBeVisible();
    expect(screen.getByLabelText("Caractéristiques")).toBeVisible();
    expect(screen.getByRole("region", { name: "Notes du MJ" })).toBeVisible();
  });

  it("offers a close button only when given onClose", () => {
    const onClose = vi.fn<() => void>();
    const { rerender } = render(<NpcSheetPanel npc={NPC} />);
    expect(
      screen.queryByRole("button", { name: "Fermer la fiche" }),
    ).not.toBeInTheDocument();
    rerender(<NpcSheetPanel npc={NPC} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Fermer la fiche" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
