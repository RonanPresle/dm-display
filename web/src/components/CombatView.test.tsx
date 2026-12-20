import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { useCallback, useMemo, useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { combatReducer, combatView, type CombatAction } from "../utils/combat";
import {
  EMPTY_COMBAT,
  addCombatants,
  type CombatState,
} from "../utils/combatState";
import { CombatView, type CombatViewProps } from "./CombatView";

const guard: NpcRecord = {
  ...npcSchema.parse({
    name: "City Guard",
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
    defense: { melee: 0, ranged: 0 },
  }),
  id: "eldoria/guard",
  world: "eldoria",
  filename: "guard.json",
};

const btn = (name: string, index?: number) =>
  index === undefined
    ? screen.getByRole("button", { name })
    : screen.getAllByRole("button", { name })[index]!;
const queryBtn = (name: string) => screen.queryByRole("button", { name });
const queryStats = () =>
  screen.queryByRole("complementary", { name: "Fiche du combattant" });
const cards = () => screen.queryAllByRole("article");
const guards = (count: number) => addCombatants(EMPTY_COMBAT, guard, count);

type LiveProps = Omit<CombatViewProps, "view" | "dispatch"> & {
  initial: CombatState;
};
/** The fight the App owns through useCombat, without its storage. */
function Live({ initial, ...p }: LiveProps) {
  const [state, setState] = useState(initial);
  const npcs = useMemo(
    () => new Map((p.allNpcs ?? p.npcs).map((n) => [n.id, n])),
    [p.allNpcs, p.npcs],
  );
  const dispatch = useCallback(
    (action: CombatAction) =>
      setState((prev) => combatReducer(prev, action, npcs)),
    [npcs],
  );
  return (
    <CombatView {...p} view={combatView(state, npcs)} dispatch={dispatch} />
  );
}

const mount = (
  initial: CombatState = EMPTY_COMBAT,
  extra: Partial<LiveProps> = {},
) => {
  const onOpenInNpc = vi.fn<CombatViewProps["onOpenInNpc"]>();
  render(
    <Live
      npcs={[guard]}
      showWorld={false}
      onOpenInNpc={onOpenInNpc}
      initial={initial}
      {...extra}
    />,
  );
  return { onOpenInNpc };
};

describe("CombatView", () => {
  it("adds a Condition to the card's own Combatant", () => {
    mount(guards(2), {
      states: [{ id: "staggered", name: "Staggered", description: "No." }],
    });
    const selects = screen.getAllByRole("combobox", { name: "+ État" });
    fireEvent.change(selects[1]!, { target: { value: "staggered" } });
    const conditions = (i: number) =>
      within(cards()[i]!).getByRole("list", { name: "États" });
    expect(conditions(1)).toHaveTextContent("staggered");
    expect(conditions(0)).toBeEmptyDOMElement();
  });

  it("lays the Page out in three columns: adversaries, fight and sheet", () => {
    mount();
    const left = screen.getByRole("region", { name: "Adversaires" });
    const center = screen.getByRole("region", { name: "Combat" });
    const right = screen.getByRole("region", { name: "Fiche" });
    expect(
      within(left).getByRole("form", { name: "Ajouter des adversaires" }),
    ).toBeVisible();
    expect(within(center).getByText(/Aucun combattant/)).toBeVisible();
    expect(right).toHaveTextContent("Cliquez sur un combattant");
    expect(
      within(left).getByRole("region", { name: "Initiative" }),
    ).toBeVisible();
  });

  it("puts the selected Combatant's sheet in the right column", () => {
    mount(guards(1));
    fireEvent.click(btn("City Guard (1)"));
    const right = screen.getByRole("region", { name: "Fiche" });
    expect(
      within(right).getByRole("complementary", { name: "Fiche du combattant" }),
    ).toBeVisible();
    expect(right).not.toHaveTextContent("Cliquez sur un combattant");
  });

  it("gives each card its NPC's quick stats", () => {
    mount(guards(1));
    expect(screen.getByRole("article")).toHaveTextContent("Enc. 4");
  });

  it("shows empty-fight state when no combatants are active", () => {
    mount();
    expect(
      screen.getByText(
        "Aucun combattant. Ajoutez des adversaires depuis la colonne de gauche ou la page PNJ.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("list", { name: "Combattants" }),
    ).not.toBeInTheDocument();
  });

  it("adds Combatants from the picker, labelled with their World", () => {
    mount(EMPTY_COMBAT, { showWorld: true });
    expect(screen.getByRole("option", { name: "City Guard (eldoria)" })).toBe(
      screen.getByRole("option"),
    );
    fireEvent.change(screen.getByRole("spinbutton", { name: "Quantité" }), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(
      within(screen.getByRole("list", { name: "Combattants" }))
        .getAllByRole("heading")
        .map((h) => h.textContent),
    ).toEqual(["City Guard (1)", "City Guard (2)"]);
    expect(screen.getByText("2 en jeu")).toBeVisible();
  });

  it("counts a single combatant in play", () => {
    mount(guards(1));
    expect(screen.getByText("1 en jeu")).toBeVisible();
  });

  it("wounds only the card's own Combatant", () => {
    mount(guards(2));
    fireEvent.click(screen.getAllByLabelText("Augmenter les blessures")[1]!);
    const wounds = (i: number) =>
      within(cards()[i]!).getByRole("button", { name: "Blessures" });
    expect(wounds(1)).toHaveTextContent("1");
    expect(wounds(0)).toHaveTextContent("0");
  });

  it("removes only the card's own Combatant", () => {
    mount(guards(2));
    fireEvent.click(btn("Retirer City Guard (2)"));
    expect(cards()).toHaveLength(1);
    expect(cards()[0]).toHaveTextContent("City Guard (1)");
  });

  it("lets a playable Combatant fill the current NPC slot from its card", () => {
    mount(guards(1));
    fireEvent.click(btn("+ Créneau PNJ"));
    fireEvent.click(btn("Joue : City Guard (1)"));
    expect(cards()[0]).toHaveAttribute("data-acted", "true");
    expect(queryBtn("Joue : City Guard (1)")).toBeNull();
  });

  it("shows the clear button when active and swaps to confirm and cancel", () => {
    mount(guards(1));
    fireEvent.click(btn("Vider le combat"));
    expect(queryBtn("Vider le combat")).not.toBeInTheDocument();
    expect(btn("Confirmer")).toBeVisible();
    expect(btn("Annuler")).toBeVisible();
  });

  it("offers no clear button on an empty fight", () => {
    mount();
    expect(queryBtn("Vider le combat")).not.toBeInTheDocument();
  });

  it("cancels the clear confirmation and keeps the fight", () => {
    mount(guards(1));
    fireEvent.click(btn("Vider le combat"));
    fireEvent.click(btn("Annuler"));
    expect(btn("Vider le combat")).toBeVisible();
    expect(cards()).toHaveLength(1);
  });

  it("clears the fight on confirm, and asks again once Combatants are back", () => {
    mount(guards(1));
    fireEvent.click(btn("Vider le combat"));
    fireEvent.click(btn("Confirmer"));
    expect(cards()).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(btn("Vider le combat")).toBeVisible();
    expect(queryBtn("Confirmer")).not.toBeInTheDocument();
  });

  it("opens the stats panel when clicking a combatant", () => {
    mount(guards(1));
    expect(queryStats()).toBeNull();
    fireEvent.click(btn("City Guard (1)"));
    const panel = queryStats()!;
    expect(panel).toBeVisible();
    expect(within(panel).getByText("Encaissement 4")).toBeVisible();
    expect(btn("City Guard (1)")).toHaveAttribute("aria-pressed", "true");
  });

  it("switches the sheet between combatants and keeps it on re-click", () => {
    mount(guards(2));
    fireEvent.click(btn("City Guard (1)"));
    expect(within(queryStats()!).getByText("Fiche · (1)")).toBeVisible();
    fireEvent.click(btn("City Guard (2)"));
    expect(within(queryStats()!).getByText("Fiche · (2)")).toBeVisible();
    fireEvent.click(btn("City Guard (2)"));
    expect(within(queryStats()!).getByText("Fiche · (2)")).toBeVisible();
  });

  it("hides stats panel when the selected combatant is removed", () => {
    mount(guards(2));
    fireEvent.click(btn("City Guard (1)"));
    fireEvent.click(btn("Retirer City Guard (1)"));
    expect(queryStats()).toBeNull();
  });

  it("looks up stats from allNpcs when npcs is world-scoped", () => {
    mount(guards(1), { npcs: [], allNpcs: [guard] });
    fireEvent.click(btn("City Guard (1)"));
    expect(within(queryStats()!).getByText("Encaissement 4")).toBeVisible();
  });

  it("forwards onPortraitClick from the stats panel", () => {
    const onPortraitClick = vi.fn<(src: string) => void>();
    const withArt = { ...guard, portrait: "guard.png" };
    mount(addCombatants(EMPTY_COMBAT, withArt, 1), {
      npcs: [withArt],
      onPortraitClick,
    });
    fireEvent.click(btn("City Guard (1)"));
    fireEvent.click(btn("Agrandir le portrait de City Guard"));
    expect(onPortraitClick).toHaveBeenCalledWith(
      "/api/worlds/eldoria/images/guard.png",
    );
  });

  it("shows the fight in English when the Language is English", () => {
    render(
      <LanguageContext value="en">
        <Live
          npcs={[guard]}
          showWorld={false}
          onOpenInNpc={vi.fn<() => void>()}
          initial={guards(1)}
        />
      </LanguageContext>,
    );
    expect(screen.getByText("1 in play")).toBeVisible();
    expect(screen.getByRole("list", { name: "Combatants" })).toBeVisible();
    expect(btn("Increase Wounds")).toBeVisible();
    expect(btn("Remove City Guard (1)")).toBeVisible();
    fireEvent.click(btn("City Guard (1)"));
    const sheet = screen.getByRole("complementary", {
      name: "Combatant sheet",
    });
    expect(within(sheet).getByText("Rival")).toBeVisible();
    expect(within(sheet).getByText("Soak 4")).toBeVisible();
    fireEvent.click(btn("Clear combat"));
    expect(btn("Confirm")).toBeVisible();
  });

  it("shows the stored selection and forwards Ouvrir dans PNJ", () => {
    const state = guards(2);
    const { onOpenInNpc } = mount({
      ...state,
      selectedCombatantId: state.combatants[1]!.id,
    });
    expect(queryStats()).toHaveTextContent("Fiche · (2)");
    fireEvent.click(btn("Ouvrir dans PNJ"));
    expect(onOpenInNpc).toHaveBeenCalledWith("eldoria/guard");
  });
});
