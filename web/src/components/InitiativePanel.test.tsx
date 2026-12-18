import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Combatant } from "../utils/combatState";
import { LanguageContext } from "../i18n/useCatalog";
import { InitiativePanel, type InitiativeProps } from "./InitiativePanel";

const SLOTS: InitiativeProps["slots"] = [
  { id: "a", side: "pc", combatantId: null },
  { id: "b", side: "npc", combatantId: null },
  { id: "c", side: "npc", combatantId: null },
];

const guard = (id: string, token: number): Combatant => ({
  id,
  npcId: "guard",
  name: "Garde",
  type: "rival",
  token,
  wounds: 0,
  strain: 0,
  woundThreshold: 5,
  members: 1,
  color: null,
  conditions: [],
  crits: [],
});
const GUARDS = [guard("g1", 1), guard("g2", 2), guard("g3", 3)];

const mount = (over: Partial<InitiativeProps> = {}, language = "fr") => {
  const handlers = {
    onAddSlot: vi.fn<InitiativeProps["onAddSlot"]>(),
    onSwitchSlot: vi.fn<InitiativeProps["onSwitchSlot"]>(),
    onRemoveSlot: vi.fn<InitiativeProps["onRemoveSlot"]>(),
    onFill: vi.fn<InitiativeProps["onFill"]>(),
    onUndo: vi.fn<InitiativeProps["onUndo"]>(),
    onNext: vi.fn<InitiativeProps["onNext"]>(),
    onReset: vi.fn<InitiativeProps["onReset"]>(),
  };
  const props: InitiativeProps = {
    slots: SLOTS,
    currentSlot: 1,
    round: 2,
    combatants: GUARDS,
    playableIds: ["g1", "g2"],
    ...handlers,
    ...over,
  };
  render(
    <LanguageContext value={language === "en" ? "en" : "fr"}>
      <InitiativePanel {...props} />
    </LanguageContext>,
  );
  return handlers;
};
const btn = (name: string) => screen.getByRole("button", { name });
/** The "Au tour de" block: its label over the side that plays. */
const turn = (label: string) => screen.getByText(label).parentElement;

describe("InitiativePanel", () => {
  it("shows the Round and the side of the current slot", () => {
    mount();
    expect(screen.getByRole("heading", { name: "Round 2" })).toBeVisible();
    expect(turn("Au tour de")).toHaveTextContent("Au tour de PNJ · qui joue ?");
  });

  it("shows a dash when there are no slots", () => {
    mount({ slots: [], currentSlot: 0 });
    expect(turn("Au tour de")).toHaveTextContent("Au tour de —");
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("marks the current slot and lists every slot in order", () => {
    mount();
    const items = within(
      screen.getByRole("list", { name: "Créneaux d’initiative" }),
    ).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[0]).not.toHaveAttribute("aria-current");
  });

  it("switches a slot side and removes a slot by its number", () => {
    const h = mount();
    fireEvent.click(btn("Créneau 1 : passer à PNJ"));
    expect(h.onSwitchSlot).toHaveBeenCalledWith("a");
    fireEvent.click(btn("Créneau 2 : passer à PJ"));
    expect(h.onSwitchSlot).toHaveBeenCalledWith("b");
    fireEvent.click(btn("Retirer le créneau 3"));
    expect(h.onRemoveSlot).toHaveBeenCalledWith("c");
  });

  it("adds PC and NPC slots and fires Suivant and Réinitialiser", () => {
    const h = mount();
    fireEvent.click(btn("+ Créneau PJ"));
    fireEvent.click(btn("+ Créneau PNJ"));
    expect(h.onAddSlot.mock.calls).toEqual([["pc"], ["npc"]]);
    fireEvent.click(btn("Suivant"));
    fireEvent.click(btn("Réinitialiser"));
    expect(h.onNext).toHaveBeenCalledOnce();
    expect(h.onReset).toHaveBeenCalledOnce();
  });

  it("speaks English when the Language is English", () => {
    mount({}, "en");
    expect(turn("Now playing")).toHaveTextContent(
      "Now playing NPC · who plays?",
    );
    expect(btn("Slot 1: switch to NPC")).toBeVisible();
    expect(btn("+ NPC slot")).toBeVisible();
  });

  it("offers the playable Tokens on the current NPC slot and fills it on click", () => {
    const h = mount();
    expect(
      screen.queryByRole("button", { name: "Faire jouer Garde (3)" }),
    ).toBeNull();
    fireEvent.click(btn("Faire jouer Garde (2)"));
    expect(h.onFill).toHaveBeenCalledWith("g2");
    expect(screen.getByText(/qui joue \?/)).toBeVisible();
  });

  it("shows the Token of the filler on a past slot and undoes it on click", () => {
    const h = mount({
      slots: [
        { id: "a", side: "npc", combatantId: "g1" },
        { id: "b", side: "npc", combatantId: null },
      ],
      currentSlot: 1,
      playableIds: ["g2"],
    });
    fireEvent.click(btn("Annuler Garde (1) au créneau 1"));
    expect(h.onUndo).toHaveBeenCalledWith("a");
  });

  it("offers nothing on a PC slot", () => {
    mount({ currentSlot: 0, playableIds: [] });
    expect(
      screen.queryByRole("group", { name: "Combattants disponibles" }),
    ).toBeNull();
  });
});
