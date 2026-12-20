import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CombatAction } from "../utils/combat";
import type { Combatant } from "../utils/combatState";
import { LanguageContext } from "../i18n/useCatalog";
import { InitiativePanel, type InitiativeView } from "./InitiativePanel";

const SLOTS: InitiativeView["slots"] = [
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

const mount = (over: Partial<InitiativeView> = {}, language = "fr") => {
  const dispatch = vi.fn<(action: CombatAction) => void>();
  const view: InitiativeView = {
    slots: SLOTS,
    currentSlot: 1,
    round: 2,
    combatants: GUARDS,
    playableIds: new Set(["g1", "g2"]),
    ...over,
  };
  render(
    <LanguageContext value={language === "en" ? "en" : "fr"}>
      <InitiativePanel view={view} dispatch={dispatch} />
    </LanguageContext>,
  );
  return dispatch;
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
    const dispatch = mount();
    fireEvent.click(btn("Créneau 1 : passer à PNJ"));
    fireEvent.click(btn("Créneau 2 : passer à PJ"));
    fireEvent.click(btn("Retirer le créneau 3"));
    expect(dispatch.mock.calls).toEqual([
      [{ type: "switchSlot", id: "a" }],
      [{ type: "switchSlot", id: "b" }],
      [{ type: "removeSlot", id: "c" }],
    ]);
  });

  it("adds PC and NPC slots and fires Suivant and Réinitialiser", () => {
    const dispatch = mount();
    fireEvent.click(btn("+ Créneau PJ"));
    fireEvent.click(btn("+ Créneau PNJ"));
    fireEvent.click(btn("Suivant"));
    fireEvent.click(btn("Réinitialiser"));
    expect(dispatch.mock.calls).toEqual([
      [{ type: "addSlot", side: "pc" }],
      [{ type: "addSlot", side: "npc" }],
      [{ type: "next" }],
      [{ type: "reset" }],
    ]);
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
    const dispatch = mount();
    expect(
      screen.queryByRole("button", { name: "Faire jouer Garde (3)" }),
    ).toBeNull();
    fireEvent.click(btn("Faire jouer Garde (2)"));
    expect(dispatch).toHaveBeenCalledWith({ type: "fill", combatantId: "g2" });
    expect(screen.getByText(/qui joue \?/)).toBeVisible();
  });

  it("shows the Token of the filler on a past slot and undoes it on click", () => {
    const dispatch = mount({
      slots: [
        { id: "a", side: "npc", combatantId: "g1" },
        { id: "b", side: "npc", combatantId: null },
      ],
      currentSlot: 1,
      playableIds: new Set(["g2"]),
    });
    fireEvent.click(btn("Annuler Garde (1) au créneau 1"));
    expect(dispatch).toHaveBeenCalledWith({ type: "undo", slotId: "a" });
  });

  it("offers nothing on a PC slot", () => {
    mount({ currentSlot: 0, playableIds: new Set() });
    expect(
      screen.queryByRole("group", { name: "Combattants disponibles" }),
    ).toBeNull();
  });
});
