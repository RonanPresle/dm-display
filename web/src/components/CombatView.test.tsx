import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { addCombatants, type Combatant } from "../utils/combatState";
import { CombatView, type CombatViewProps } from "./CombatView";

const guard: NpcRecord = {
  ...npcSchema.parse({
    name: "City Guard",
    type: "minion",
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

const btn = (name: string) => screen.getByRole("button", { name });
const queryBtn = (name: string) => screen.queryByRole("button", { name });
const queryStats = () =>
  screen.queryByRole("complementary", { name: "Fiche du combattant" });

const mount = (
  combatants: Combatant[] = [],
  showWorld = false,
  extra: Partial<CombatViewProps> = {},
) => {
  const spies = {
    onAdd: vi.fn<CombatViewProps["onAdd"]>(),
    onWoundsChange: vi.fn<CombatViewProps["onWoundsChange"]>(),
    onStrainChange: vi.fn<CombatViewProps["onStrainChange"]>(),
    onColorChange: vi.fn<CombatViewProps["onColorChange"]>(),
    onRemove: vi.fn<CombatViewProps["onRemove"]>(),
    onClear: vi.fn<CombatViewProps["onClear"]>(),
  };
  const props = { npcs: [guard], showWorld, ...spies, ...extra };
  const ui = (c: Combatant[]) => <CombatView {...props} combatants={c} />;
  const view = render(ui(combatants));
  const update = (list: Combatant[]) => view.rerender(ui(list));
  return { ...view, ...spies, update };
};

describe("CombatView", () => {
  it("shows empty-fight state when no combatants are active", () => {
    mount([]);
    expect(
      screen.getByText(
        "Aucun combattant pour l’instant. Choisissez un PNJ ci-dessus pour commencer le combat.",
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
    mount(addCombatants([], guard, 2));
    expect(screen.getByText("2 combattants")).toBeVisible();
    const list = screen.getByRole("list", { name: "Combattants" });
    expect(within(list).getAllByRole("article")).toHaveLength(2);
    expect(
      within(list)
        .getAllByRole("heading")
        .map((h) => h.textContent),
    ).toEqual(["City Guard #1", "City Guard #2"]);
    expect(
      screen.queryByText(/Aucun combattant pour l’instant/),
    ).not.toBeInTheDocument();
  });

  it("uses singular label when exactly one combatant is active", () => {
    mount(addCombatants([], guard, 1));
    expect(screen.getByText("1 combattant")).toBeVisible();
  });

  it("forwards wounds changes with combatant id", () => {
    const combatants = addCombatants([], guard, 2);
    const { onWoundsChange } = mount(combatants);
    fireEvent.click(screen.getAllByLabelText("Augmenter les blessures")[1]!);
    expect(onWoundsChange).toHaveBeenCalledWith(combatants[1]!.id, 1);
  });

  it("forwards strain changes with combatant id", () => {
    const nemesis = { ...addCombatants([], guard, 1)[0]!, strainThreshold: 10 };
    const { onStrainChange } = mount([nemesis]);
    fireEvent.click(btn("Augmenter le stress"));
    expect(onStrainChange).toHaveBeenCalledWith(nemesis.id, 1);
  });

  it("forwards token color changes with combatant id", () => {
    const combatants = addCombatants([], guard, 1);
    const { onColorChange } = mount(combatants);
    fireEvent.click(btn("Ciel"));
    expect(onColorChange).toHaveBeenCalledWith(combatants[0]!.id, "sky");
  });

  it("forwards individual combatant removal with id", () => {
    const combatants = addCombatants([], guard, 2);
    const { onRemove } = mount(combatants);
    fireEvent.click(btn("Retirer City Guard #2"));
    expect(onRemove).toHaveBeenCalledWith(combatants[1]!.id);
  });

  it("shows the clear button when active and swaps to confirm and cancel", () => {
    const { unmount } = mount([]);
    expect(queryBtn("Vider le combat")).not.toBeInTheDocument();
    unmount();
    mount(addCombatants([], guard, 1));
    fireEvent.click(btn("Vider le combat"));
    expect(queryBtn("Vider le combat")).not.toBeInTheDocument();
    expect(btn("Confirmer")).toBeVisible();
    expect(btn("Annuler")).toBeVisible();
  });

  it("cancels clear confirmation without calling onClear", () => {
    const { onClear } = mount(addCombatants([], guard, 1));
    fireEvent.click(btn("Vider le combat"));
    fireEvent.click(btn("Annuler"));
    expect(btn("Vider le combat")).toBeVisible();
    expect(onClear).not.toHaveBeenCalled();
  });

  it("calls onClear and resets confirmation state on confirm", () => {
    const { onClear } = mount(addCombatants([], guard, 1));
    fireEvent.click(btn("Vider le combat"));
    fireEvent.click(btn("Confirmer"));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(btn("Vider le combat")).toBeVisible();
  });

  it("resets clear confirmation after combatants empty out and are re-added", () => {
    const initial = addCombatants([], guard, 1);
    const { update } = mount(initial);
    fireEvent.click(btn("Vider le combat"));
    update([]);
    update(initial);
    expect(btn("Vider le combat")).toBeVisible();
    expect(queryBtn("Confirmer")).not.toBeInTheDocument();
  });

  it("opens stats panel side-by-side when clicking a combatant", () => {
    mount(addCombatants([], guard, 1));
    expect(queryStats()).toBeNull();
    fireEvent.click(btn("City Guard #1"));
    const panel = queryStats()!;
    expect(panel).toBeVisible();
    expect(within(panel).getByText("Encaissement 4")).toBeVisible();
    expect(btn("City Guard #1")).toHaveAttribute("aria-pressed", "true");
    expect(panel.parentElement).toHaveClass(
      "grid",
      "lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]",
    );
  });

  it("switches stats panel between combatants and toggles off on re-click", () => {
    mount(addCombatants([], guard, 2));
    fireEvent.click(btn("City Guard #1"));
    expect(within(queryStats()!).getByRole("heading")).toHaveTextContent(
      "City Guard #1",
    );
    fireEvent.click(btn("City Guard #2"));
    expect(within(queryStats()!).getByRole("heading")).toHaveTextContent(
      "City Guard #2",
    );
    fireEvent.click(btn("City Guard #2"));
    expect(queryStats()).toBeNull();
  });

  it("closes stats panel when clicking close", () => {
    mount(addCombatants([], guard, 1));
    fireEvent.click(btn("City Guard #1"));
    fireEvent.click(btn("Fermer la fiche"));
    expect(queryStats()).toBeNull();
  });

  it("hides stats panel when the selected combatant is removed", () => {
    const combatants = addCombatants([], guard, 2);
    const { update } = mount(combatants);
    fireEvent.click(btn("City Guard #1"));
    update([combatants[1]!]);
    expect(queryStats()).toBeNull();
  });

  it("looks up stats from allNpcs when npcs is world-scoped", () => {
    mount(addCombatants([], guard, 1), false, { npcs: [], allNpcs: [guard] });
    fireEvent.click(btn("City Guard #1"));
    expect(within(queryStats()!).getByText("Encaissement 4")).toBeVisible();
  });

  it("forwards onPortraitClick from the stats panel", () => {
    const onPortraitClick = vi.fn<(src: string) => void>();
    const withArt = { ...guard, portrait: "guard.png" };
    mount(addCombatants([], withArt, 1), false, {
      npcs: [withArt],
      onPortraitClick,
    });
    fireEvent.click(btn("City Guard #1"));
    fireEvent.click(btn("Agrandir le portrait de City Guard"));
    expect(onPortraitClick).toHaveBeenCalledWith(
      "/api/worlds/eldoria/images/guard.png",
    );
  });

  it("shows the fight in English when the Language is English", () => {
    const combatants = addCombatants([], guard, 1);
    const onAll = vi.fn<() => void>();
    render(
      <LanguageContext value="en">
        <CombatView
          npcs={[guard]}
          showWorld={false}
          combatants={combatants}
          onAdd={onAll}
          onWoundsChange={onAll}
          onStrainChange={onAll}
          onColorChange={onAll}
          onRemove={onAll}
          onClear={onAll}
        />
      </LanguageContext>,
    );
    expect(screen.getByText("1 combatant")).toBeVisible();
    expect(screen.getByRole("list", { name: "Combatants" })).toBeVisible();
    expect(btn("Increase Wounds")).toBeVisible();
    expect(btn("Remove City Guard #1")).toBeVisible();
    fireEvent.click(btn("City Guard #1"));
    const sheet = screen.getByRole("complementary", {
      name: "Combatant sheet",
    });
    expect(within(sheet).getByText("Minion")).toBeVisible();
    expect(within(sheet).getByText("Soak 4")).toBeVisible();
    fireEvent.click(btn("Clear combat"));
    expect(btn("Confirm")).toBeVisible();
  });
});
