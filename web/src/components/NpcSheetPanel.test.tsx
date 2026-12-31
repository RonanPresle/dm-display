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

const editing = { onEdit: () => {}, onDuplicate: () => {} };

describe("NpcSheetPanel", () => {
  it("shows the prompt in the chosen Language when nothing is selected", () => {
    const { rerender } = render(<NpcSheetPanel {...editing} npc={undefined} />);
    expect(
      screen.getByText("Sélectionnez un PNJ pour afficher sa fiche."),
    ).toBeVisible();
    rerender(
      <LanguageContext value="en">
        <NpcSheetPanel {...editing} npc={undefined} />
      </LanguageContext>,
    );
    expect(
      screen.getByText("Select an NPC to show their sheet."),
    ).toBeVisible();
  });

  it("shows the PNJ header over the sheet", () => {
    render(<NpcSheetPanel {...editing} npc={NPC} />);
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

  it("shows the initials and no zoom button when the NPC has no portrait", () => {
    render(
      <NpcSheetPanel
        {...editing}
        npc={NPC}
        onPortraitClick={vi.fn<(src: string) => void>()}
      />,
    );
    const initials = screen.getByRole("img", { name: "Initiales de Garde" });
    expect(initials).toHaveTextContent("G");
    expect(initials).toHaveClass("font-heading");
    expect(screen.queryByRole("button", { name: /Agrandir/ })).toBeNull();
  });

  it("falls back to the initials, without zoom, when the portrait fails to load", () => {
    render(
      <NpcSheetPanel
        {...editing}
        npc={{ ...NPC, portrait: "pnj/missing.png" }}
        onPortraitClick={vi.fn<(src: string) => void>()}
      />,
    );
    expect(screen.getByRole("button", { name: /Agrandir/ })).toBeVisible();
    fireEvent.error(screen.getByRole("img", { name: "Portrait de Garde" }));
    expect(
      screen.getByRole("img", { name: "Initiales de Garde" }),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /Agrandir/ })).toBeNull();
  });

  it("offers to edit and to duplicate the NPC shown", () => {
    const onEdit = vi.fn<(npc: unknown) => void>();
    const onDuplicate = vi.fn<(npc: unknown) => void>();
    render(
      <NpcSheetPanel npc={NPC} onEdit={onEdit} onDuplicate={onDuplicate} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.click(screen.getByRole("button", { name: "Dupliquer" }));
    expect(onEdit).toHaveBeenCalledWith(NPC);
    expect(onDuplicate).toHaveBeenCalledWith(NPC);
  });
});
