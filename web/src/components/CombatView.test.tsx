import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import {
  EMPTY_COMBAT,
  addCombatants,
  type Combatant,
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
const INITIATIVE: CombatViewProps["initiative"] = {
  slots: [],
  currentSlot: 0,
  round: 1,
  combatants: [],
  playableIds: [],
  onFill: vi.fn<(id: string) => void>(),
  onUndo: vi.fn<(id: string) => void>(),
  onAddSlot: vi.fn<(side: "pc" | "npc") => void>(),
  onSwitchSlot: vi.fn<(id: string) => void>(),
  onRemoveSlot: vi.fn<(id: string) => void>(),
  onNext: vi.fn<() => void>(),
  onReset: vi.fn<() => void>(),
};

const queryBtn = (name: string) => screen.queryByRole("button", { name });
const queryStats = () =>
  screen.queryByRole("complementary", { name: "Fiche du combattant" });

type ViewProps = Omit<CombatViewProps, "selectedCombatantId" | "onSelect">;
// Stands in for the stored selection the App owns.
function Selectable(p: ViewProps) {
  const [id, setId] = useState<string | null>(null);
  return <CombatView {...p} selectedCombatantId={id} onSelect={setId} />;
}

const mount = (
  combatants: Combatant[] = [],
  showWorld = false,
  extra: Partial<ViewProps> = {},
) => {
  const spies = {
    onAdd: vi.fn<CombatViewProps["onAdd"]>(),
    onWoundsChange: vi.fn<CombatViewProps["onWoundsChange"]>(),
    onStrainChange: vi.fn<CombatViewProps["onStrainChange"]>(),
    onColorChange: vi.fn<CombatViewProps["onColorChange"]>(),
    onConditionAdd: vi.fn<CombatViewProps["onConditionAdd"]>(),
    onConditionRemove: vi.fn<CombatViewProps["onConditionRemove"]>(),
    onRemove: vi.fn<CombatViewProps["onRemove"]>(),
    onCritAdd: vi.fn<CombatViewProps["onCritAdd"]>(),
    onMinionCrit: vi.fn<CombatViewProps["onMinionCrit"]>(),
    onCritHeal: vi.fn<CombatViewProps["onCritHeal"]>(),
    onClear: vi.fn<CombatViewProps["onClear"]>(),
    onOpenInNpc: vi.fn<CombatViewProps["onOpenInNpc"]>(),
  };
  const props = {
    npcs: [guard],
    showWorld,
    initiative: INITIATIVE,
    ...spies,
    ...extra,
  };
  const ui = (c: Combatant[]) => <Selectable {...props} combatants={c} />;
  const view = render(ui(combatants));
  const update = (list: Combatant[]) => view.rerender(ui(list));
  return { ...view, ...spies, update };
};

describe("CombatView", () => {
  it("adds a Condition to the card's own Combatant", () => {
    const combatants = addCombatants(EMPTY_COMBAT, guard, 2).combatants;
    const { onConditionAdd } = mount(combatants, false, {
      states: [{ id: "staggered", name: "Staggered", description: "No." }],
    });
    const selects = screen.getAllByRole("combobox", { name: "+ État" });
    fireEvent.change(selects[1]!, { target: { value: "staggered" } });
    expect(onConditionAdd).toHaveBeenCalledWith(combatants[1]!.id, "staggered");
  });

  it("lays the Page out in three columns: adversaries, fight and sheet", () => {
    mount([]);
    const left = screen.getByRole("region", { name: "Adversaires" });
    const center = screen.getByRole("region", { name: "Combat" });
    const right = screen.getByRole("region", { name: "Fiche" });
    expect(
      within(left).getByRole("form", { name: "Ajouter des adversaires" }),
    ).toBeVisible();
    expect(within(center).getByText(/Aucun combattant/)).toBeVisible();
    expect(right).toHaveTextContent("Sélectionnez un combattant");
    expect(
      within(left).getByRole("region", { name: "Initiative" }),
    ).toBeVisible();
  });

  it("puts the selected Combatant's sheet in the right column", () => {
    mount(addCombatants(EMPTY_COMBAT, guard, 1).combatants);
    fireEvent.click(btn("City Guard (1)"));
    const right = screen.getByRole("region", { name: "Fiche" });
    expect(
      within(right).getByRole("complementary", { name: "Fiche du combattant" }),
    ).toBeVisible();
    expect(right).not.toHaveTextContent("Sélectionnez un combattant");
  });

  it("gives each card its NPC's quick stats", () => {
    mount(addCombatants(EMPTY_COMBAT, guard, 1).combatants);
    expect(screen.getByRole("article")).toHaveTextContent("Enc. 4 · Bl. 5");
  });

  it("shows empty-fight state when no combatants are active", () => {
    mount([]);
    expect(
      screen.getByText(
        "Aucun combattant pour l’instant. Choisissez un PNJ à gauche pour commencer le combat.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("list", { name: "Combattants" }),
    ).not.toBeInTheDocument();
  });

  it("renders CombatNpcPicker with world labels and forwards onAdd", () => {
    const { onAdd } = mount([], true);
    expect(screen.getByRole("option", { name: "City Guard (eldoria)" })).toBe(
      screen.getByRole("option"),
    );
    fireEvent.change(screen.getByRole("spinbutton", { name: "Quantité" }), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(onAdd).toHaveBeenCalledWith(guard, 2);
  });

  it("lists active combatants with count and hides empty state", () => {
    mount(addCombatants(EMPTY_COMBAT, guard, 2).combatants);
    expect(screen.getByText("2 combattants")).toBeVisible();
    const list = screen.getByRole("list", { name: "Combattants" });
    expect(within(list).getAllByRole("article")).toHaveLength(2);
    expect(
      within(list)
        .getAllByRole("heading")
        .map((h) => h.textContent),
    ).toEqual(["City Guard (1)", "City Guard (2)"]);
    expect(
      screen.queryByText(/Aucun combattant pour l’instant/),
    ).not.toBeInTheDocument();
  });

  it("uses singular label when exactly one combatant is active", () => {
    mount(addCombatants(EMPTY_COMBAT, guard, 1).combatants);
    expect(screen.getByText("1 combattant")).toBeVisible();
  });

  it("forwards wounds changes with combatant id", () => {
    const combatants = addCombatants(EMPTY_COMBAT, guard, 2).combatants;
    const { onWoundsChange } = mount(combatants);
    fireEvent.click(screen.getAllByLabelText("Augmenter les blessures")[1]!);
    expect(onWoundsChange).toHaveBeenCalledWith(combatants[1]!.id, 1);
  });

  it("forwards strain changes with combatant id", () => {
    const nemesis = {
      ...addCombatants(EMPTY_COMBAT, guard, 1).combatants[0]!,
      type: "nemesis" as const,
      strainThreshold: 10,
    };
    const { onStrainChange } = mount([nemesis]);
    fireEvent.click(btn("Augmenter le stress"));
    expect(onStrainChange).toHaveBeenCalledWith(nemesis.id, 1);
  });

  it("forwards token color changes with combatant id", () => {
    const combatants = addCombatants(EMPTY_COMBAT, guard, 1).combatants;
    const { onColorChange } = mount(combatants);
    fireEvent.click(btn("Jeton 1 : choisir la couleur"));
    fireEvent.click(btn("Bleu"));
    expect(onColorChange).toHaveBeenCalledWith(combatants[0]!.id, "blue");
  });

  it("forwards individual combatant removal with id", () => {
    const combatants = addCombatants(EMPTY_COMBAT, guard, 2).combatants;
    const { onRemove } = mount(combatants);
    fireEvent.click(btn("Retirer City Guard (2)"));
    expect(onRemove).toHaveBeenCalledWith(combatants[1]!.id);
  });

  it("shows the clear button when active and swaps to confirm and cancel", () => {
    const { unmount } = mount([]);
    expect(queryBtn("Vider le combat")).not.toBeInTheDocument();
    unmount();
    mount(addCombatants(EMPTY_COMBAT, guard, 1).combatants);
    fireEvent.click(btn("Vider le combat"));
    expect(queryBtn("Vider le combat")).not.toBeInTheDocument();
    expect(btn("Confirmer")).toBeVisible();
    expect(btn("Annuler")).toBeVisible();
  });

  it("cancels clear confirmation without calling onClear", () => {
    const { onClear } = mount(addCombatants(EMPTY_COMBAT, guard, 1).combatants);
    fireEvent.click(btn("Vider le combat"));
    fireEvent.click(btn("Annuler"));
    expect(btn("Vider le combat")).toBeVisible();
    expect(onClear).not.toHaveBeenCalled();
  });

  it("calls onClear and resets confirmation state on confirm", () => {
    const { onClear } = mount(addCombatants(EMPTY_COMBAT, guard, 1).combatants);
    fireEvent.click(btn("Vider le combat"));
    fireEvent.click(btn("Confirmer"));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(btn("Vider le combat")).toBeVisible();
  });

  it("resets clear confirmation after combatants empty out and are re-added", () => {
    const initial = addCombatants(EMPTY_COMBAT, guard, 1).combatants;
    const { update } = mount(initial);
    fireEvent.click(btn("Vider le combat"));
    update([]);
    update(initial);
    expect(btn("Vider le combat")).toBeVisible();
    expect(queryBtn("Confirmer")).not.toBeInTheDocument();
  });

  it("opens the stats panel when clicking a combatant", () => {
    mount(addCombatants(EMPTY_COMBAT, guard, 1).combatants);
    expect(queryStats()).toBeNull();
    fireEvent.click(btn("City Guard (1)"));
    const panel = queryStats()!;
    expect(panel).toBeVisible();
    expect(within(panel).getByText("Encaissement 4")).toBeVisible();
    expect(btn("City Guard (1)")).toHaveAttribute("aria-pressed", "true");
  });

  it("switches stats panel between combatants and toggles off on re-click", () => {
    mount(addCombatants(EMPTY_COMBAT, guard, 2).combatants);
    fireEvent.click(btn("City Guard (1)"));
    expect(within(queryStats()!).getByRole("heading")).toHaveTextContent(
      "City Guard (1)",
    );
    fireEvent.click(btn("City Guard (2)"));
    expect(within(queryStats()!).getByRole("heading")).toHaveTextContent(
      "City Guard (2)",
    );
    fireEvent.click(btn("City Guard (2)"));
    expect(queryStats()).toBeNull();
  });

  it("closes stats panel when clicking close", () => {
    mount(addCombatants(EMPTY_COMBAT, guard, 1).combatants);
    fireEvent.click(btn("City Guard (1)"));
    fireEvent.click(btn("Fermer la fiche"));
    expect(queryStats()).toBeNull();
  });

  it("hides stats panel when the selected combatant is removed", () => {
    const combatants = addCombatants(EMPTY_COMBAT, guard, 2).combatants;
    const { update } = mount(combatants);
    fireEvent.click(btn("City Guard (1)"));
    update([combatants[1]!]);
    expect(queryStats()).toBeNull();
  });

  it("looks up stats from allNpcs when npcs is world-scoped", () => {
    mount(addCombatants(EMPTY_COMBAT, guard, 1).combatants, false, {
      npcs: [],
      allNpcs: [guard],
    });
    fireEvent.click(btn("City Guard (1)"));
    expect(within(queryStats()!).getByText("Encaissement 4")).toBeVisible();
  });

  it("forwards onPortraitClick from the stats panel", () => {
    const onPortraitClick = vi.fn<(src: string) => void>();
    const withArt = { ...guard, portrait: "guard.png" };
    mount(addCombatants(EMPTY_COMBAT, withArt, 1).combatants, false, {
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
    const combatants = addCombatants(EMPTY_COMBAT, guard, 1).combatants;
    const onAll = vi.fn<() => void>();
    render(
      <LanguageContext value="en">
        <Selectable
          onOpenInNpc={onAll}
          npcs={[guard]}
          showWorld={false}
          combatants={combatants}
          initiative={INITIATIVE}
          onAdd={onAll}
          onWoundsChange={onAll}
          onStrainChange={onAll}
          onColorChange={onAll}
          onConditionAdd={onAll}
          onConditionRemove={onAll}
          onRemove={onAll}
          onCritAdd={onAll}
          onMinionCrit={onAll}
          onCritHeal={onAll}
          onClear={onAll}
        />
      </LanguageContext>,
    );
    expect(screen.getByText("1 combatant")).toBeVisible();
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

  it("selects a card, and a second click on it deselects", () => {
    mount(addCombatants(EMPTY_COMBAT, guard, 2).combatants);
    fireEvent.click(btn("City Guard (2)"));
    expect(queryStats()).toHaveTextContent("City Guard (2)");
    fireEvent.click(btn("City Guard (2)", 0));
    expect(queryStats()).toBeNull();
  });

  it("shows the stored selection and forwards Ouvrir dans PNJ", () => {
    const combatants = addCombatants(EMPTY_COMBAT, guard, 2).combatants;
    const onOpenInNpc = vi.fn<CombatViewProps["onOpenInNpc"]>();
    render(
      <CombatView
        npcs={[guard]}
        showWorld={false}
        combatants={combatants}
        initiative={INITIATIVE}
        selectedCombatantId={combatants[1]!.id}
        onSelect={vi.fn<() => void>()}
        onOpenInNpc={onOpenInNpc}
        onAdd={vi.fn<() => void>()}
        onWoundsChange={vi.fn<() => void>()}
        onStrainChange={vi.fn<() => void>()}
        onColorChange={vi.fn<() => void>()}
        onConditionAdd={vi.fn<() => void>()}
        onConditionRemove={vi.fn<() => void>()}
        onRemove={vi.fn<() => void>()}
        onCritAdd={vi.fn<() => void>()}
        onMinionCrit={vi.fn<() => void>()}
        onCritHeal={vi.fn<() => void>()}
        onClear={vi.fn<() => void>()}
      />,
    );
    expect(queryStats()).toHaveTextContent("City Guard (2)");
    fireEvent.click(btn("Ouvrir dans PNJ"));
    expect(onOpenInNpc).toHaveBeenCalledWith("eldoria/guard");
  });
});
