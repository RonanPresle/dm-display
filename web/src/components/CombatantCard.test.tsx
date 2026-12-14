import { npcSchema, type NpcRecord, type RuleEntry } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  COMBATANT_COLORS,
  type Combatant,
  type CombatantColor,
} from "../utils/combatState";
import { createRuleLookup } from "../utils/ruleLookup";
import { CombatantCard, type CombatantCardProps } from "./CombatantCard";

const BASE: Combatant = {
  id: "c1",
  npcId: "eldoria/guard",
  name: "City Guard",
  type: "minion",
  woundThreshold: 5,
  members: 1,
  token: 2,
  wounds: 0,
  strain: 0,
  color: null,
  conditions: [],
  crits: [],
};

function renderCard(
  overrides: Partial<Combatant> = {},
  handlers: Partial<Omit<CombatantCardProps, "combatant">> = {},
) {
  const props: CombatantCardProps = {
    combatant: { ...BASE, ...overrides },
    onWoundsChange: vi.fn<(wounds: number) => void>(),
    onStrainChange: vi.fn<(strain: number) => void>(),
    onColorChange: vi.fn<(color: CombatantColor | null) => void>(),
    onConditionAdd: vi.fn<(condition: string) => void>(),
    onConditionRemove: vi.fn<(condition: string) => void>(),
    onRemove: vi.fn<() => void>(),
    onCritAdd: vi.fn<(total: number) => void>(),
    onMinionCrit: vi.fn<() => void>(),
    onCritHeal: vi.fn<(critId: string) => void>(),
    ...handlers,
  };
  return { ...render(<CombatantCard {...props} />), props };
}

describe("CombatantCard", () => {
  it("shows standing/total next to a Minion group's title, dropping as wounds rise", () => {
    const group = { type: "minion" as const, members: 3, woundThreshold: 5 };
    const { props, rerender } = renderCard(group);
    expect(screen.getByRole("article")).toHaveTextContent("3/3 sbires");
    rerender(
      <CombatantCard {...props} combatant={{ ...BASE, ...group, wounds: 6 }} />,
    );
    expect(screen.getByRole("article")).toHaveTextContent("2/3 sbires");
  });

  it("tracks a group's wounds against the pooled threshold", () => {
    renderCard({ type: "minion", members: 3, woundThreshold: 5 });
    expect(screen.getByText("/ 15")).toBeVisible();
  });

  it("flags a group as incapacitated only above the pooled threshold", () => {
    const group = { type: "minion" as const, members: 3, woundThreshold: 5 };
    const { unmount } = renderCard({ ...group, wounds: 15 });
    expect(screen.getByRole("article")).toHaveAttribute(
      "data-incapacitated",
      "false",
    );
    unmount();
    renderCard({ ...group, wounds: 16 });
    expect(screen.getByText("Hors de combat")).toBeVisible();
  });

  it("shows no group count on a lone Combatant", () => {
    renderCard({ type: "rival" });
    expect(screen.getByRole("article")).not.toHaveTextContent("sbires");
  });

  it("renders combatant name with instance number", () => {
    renderCard();
    expect(screen.getByRole("article")).toHaveTextContent("City Guard (2)");
  });

  it("displays wounds and adjusts them with + and - buttons", () => {
    const { props, rerender } = renderCard({ wounds: 0, woundThreshold: 5 });
    const dec = screen.getByRole("button", { name: "Diminuer les blessures" });
    const inc = screen.getByRole("button", { name: "Augmenter les blessures" });
    expect(dec).toBeDisabled();
    expect(screen.getByText("/ 5")).toBeVisible();
    fireEvent.click(inc);
    expect(props.onWoundsChange).toHaveBeenCalledWith(1);
    rerender(<CombatantCard {...props} combatant={{ ...BASE, wounds: 3 }} />);
    expect(dec).toBeEnabled();
    fireEvent.click(dec);
    expect(props.onWoundsChange).toHaveBeenCalledWith(2);
  });

  it("turns the number into a field on click; Enter commits, clamped to 0..2x threshold", () => {
    const { props } = renderCard({ wounds: 1, woundThreshold: 5 });
    expect(screen.queryByRole("spinbutton", { name: "Blessures" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Blessures" }));
    const input = screen.getByRole("spinbutton", { name: "Blessures" });
    expect(input).toHaveValue(1);
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: "99" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(props.onWoundsChange).toHaveBeenLastCalledWith(10);
    expect(screen.queryByRole("spinbutton", { name: "Blessures" })).toBeNull();
  });

  it("commits the typed value on blur and clamps negatives to 0", () => {
    const { props } = renderCard({ wounds: 3 });
    fireEvent.click(screen.getByRole("button", { name: "Blessures" }));
    fireEvent.change(screen.getByRole("spinbutton", { name: "Blessures" }), {
      target: { value: "-4" },
    });
    fireEvent.blur(screen.getByRole("spinbutton", { name: "Blessures" }));
    expect(props.onWoundsChange).toHaveBeenLastCalledWith(0);
  });

  it("cancels the edit on Escape and ignores an empty field", () => {
    const { props } = renderCard({ wounds: 3 });
    fireEvent.click(screen.getByRole("button", { name: "Blessures" }));
    const input = screen.getByRole("spinbutton", { name: "Blessures" });
    fireEvent.change(input, { target: { value: "4" } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Blessures" })).toHaveTextContent(
      "3",
    );
    fireEvent.click(screen.getByRole("button", { name: "Blessures" }));
    const again = screen.getByRole("spinbutton", { name: "Blessures" });
    fireEvent.change(again, { target: { value: "" } });
    fireEvent.keyDown(again, { key: "Enter" });
    expect(props.onWoundsChange).not.toHaveBeenCalled();
  });

  it("disables + at twice the threshold and shows the bar fill", () => {
    renderCard({ wounds: 10, woundThreshold: 5 });
    expect(
      screen.getByRole("button", { name: "Augmenter les blessures" }),
    ).toBeDisabled();
    expect(screen.getByRole("progressbar", { hidden: true })).toHaveAttribute(
      "max",
      "10",
    );
  });

  it("renders the strain tracker for nemeses only, even if a rival carries a threshold", () => {
    const { props, rerender } = renderCard({
      type: "rival",
      strainThreshold: 10,
    });
    expect(screen.queryByRole("button", { name: "Stress" })).toBeNull();
    rerender(
      <CombatantCard
        {...props}
        combatant={{ ...BASE, type: "nemesis", strain: 2, strainThreshold: 10 }}
      />,
    );
    expect(screen.getByText("/ 10")).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "Augmenter le stress" }),
    );
    expect(props.onStrainChange).toHaveBeenCalledWith(3);
  });

  it("shows the Token number and opens the colour picker only when it is clicked", () => {
    const { props } = renderCard({ color: null });
    const token = screen.getByRole("button", {
      name: "Jeton 2 : choisir la couleur",
    });
    expect(token).toHaveTextContent("2");
    expect(
      screen.queryByRole("group", { name: "Couleur du jeton" }),
    ).toBeNull();
    fireEvent.click(token);
    const group = screen.getByRole("group", { name: "Couleur du jeton" });
    expect(within(group).getAllByRole("button")).toHaveLength(
      COMBATANT_COLORS.length + 1,
    );
    expect(props.onColorChange).not.toHaveBeenCalled();
  });

  it("offers the palette and No colour in the picker and notifies onColorChange", () => {
    const { props, rerender } = renderCard({ color: null });
    const token = screen.getByRole("button", {
      name: "Jeton 2 : choisir la couleur",
    });
    fireEvent.click(token);
    const group = screen.getByRole("group", { name: "Couleur du jeton" });
    expect(
      within(group)
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label")),
    ).toEqual([
      "Aucune couleur",
      "Orange",
      "Violet",
      "Vert",
      "Jaune",
      "Rose",
      "Blanc",
      "Bleu",
      "Marron",
    ]);
    expect(
      within(group).getByRole("button", { name: "Aucune couleur" }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(group).getByRole("button", { name: "Bleu" }));
    expect(props.onColorChange).toHaveBeenCalledWith("blue");
    expect(
      screen.queryByRole("group", { name: "Couleur du jeton" }),
    ).toBeNull();

    rerender(
      <CombatantCard {...props} combatant={{ ...BASE, color: "blue" }} />,
    );
    fireEvent.click(token);
    const reopened = screen.getByRole("group", { name: "Couleur du jeton" });
    expect(
      within(reopened).getByRole("button", { name: "Bleu" }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(
      within(reopened).getByRole("button", { name: "Aucune couleur" }),
    );
    expect(props.onColorChange).toHaveBeenCalledWith(null);
  });

  it("draws the Token disc in its colour, dashed when it has none", () => {
    const { props, rerender } = renderCard({ color: null });
    const article = screen.getByRole("article");
    const token = screen.getByRole("button", {
      name: "Jeton 2 : choisir la couleur",
    });
    expect(article).not.toHaveAttribute("data-color");
    expect(token).toHaveClass("border-dashed");

    rerender(
      <CombatantCard {...props} combatant={{ ...BASE, color: "green" }} />,
    );
    expect(article).toHaveAttribute("data-color", "green");
    expect(token).toHaveClass("bg-green-500");
    expect(token).not.toHaveClass("border-dashed");
  });

  it("marks card incapacitated with rose styling while keeping controls enabled", () => {
    const { props, rerender } = renderCard({ wounds: 5, woundThreshold: 5 });
    const article = screen.getByRole("article");
    expect(article).toHaveAttribute("data-incapacitated", "false");
    expect(article).toHaveClass("border-slate-800", "bg-slate-900/80");

    rerender(
      <CombatantCard
        {...props}
        combatant={{ ...BASE, wounds: 6, woundThreshold: 5 }}
      />,
    );
    expect(article).toHaveAttribute("data-incapacitated", "true");
    expect(article).toHaveClass(
      "border-rose-700/70",
      "bg-rose-950/20",
      "opacity-80",
    );
    const dec = screen.getByRole("button", { name: "Diminuer les blessures" });
    expect(dec).toBeEnabled();
    fireEvent.click(dec);
    expect(props.onWoundsChange).toHaveBeenCalledWith(5);
  });

  it("shows incapacitated badge and strikes through title when incapacitated", () => {
    const { props, rerender } = renderCard({
      type: "nemesis",
      strain: 10,
      strainThreshold: 10,
    });
    expect(screen.queryByText("Hors de combat")).toBeNull();
    expect(screen.getByRole("heading")).not.toHaveClass("line-through");

    rerender(
      <CombatantCard
        {...props}
        combatant={{
          ...BASE,
          type: "nemesis",
          strain: 11,
          strainThreshold: 10,
        }}
      />,
    );
    expect(screen.getByText("Hors de combat")).toBeVisible();
    expect(screen.getByRole("heading")).toHaveClass(
      "line-through",
      "text-slate-400",
    );
  });

  it("calls onRemove when clicking the remove button", () => {
    const { props } = renderCard();
    fireEvent.click(
      screen.getByRole("button", { name: "Retirer City Guard (2)" }),
    );
    expect(props.onRemove).toHaveBeenCalledTimes(1);
  });

  it("renders selectable title button and highlights card when selected", () => {
    const onSelect = vi.fn<() => void>();
    const { props, rerender } = renderCard({}, { onSelect, selected: false });
    const article = screen.getByRole("article");
    const heading = screen.getByRole("heading", { name: "City Guard (2)" });
    const titleBtn = within(heading).getByRole("button", {
      name: "City Guard (2)",
    });
    expect(titleBtn).toHaveAttribute("aria-pressed", "false");
    expect(article).not.toHaveClass("ring-2");
    fireEvent.click(titleBtn);
    expect(onSelect).toHaveBeenCalledTimes(1);

    rerender(<CombatantCard {...props} selected />);
    expect(titleBtn).toHaveAttribute("aria-pressed", "true");
    expect(article).toHaveClass("ring-2", "ring-amber-400/70");
  });

  describe("compact summary", () => {
    const npc: NpcRecord = {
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
        defense: { melee: 1, ranged: 0 },
        weapons: [
          {
            name: "Spear",
            skill: "melee",
            damage: 6,
            range: "engaged",
            qualities: [{ id: "pierce", rating: 2 }],
          },
        ],
      }),
      id: "eldoria/guard",
      world: "eldoria",
      filename: "guard.json",
    };
    const rules = createRuleLookup({
      qualities: {
        type: "qualities",
        label: "Qualities",
        entries: [{ id: "pierce", name: "Pierce", description: "No soak." }],
      },
    });

    it("shows the type and the quick stats", () => {
      renderCard({}, { npc });
      const card = screen.getByRole("article");
      expect(card).toHaveTextContent("Sbire");
      expect(card).toHaveTextContent("Enc. 4 · Bl. 5 · Déf. 1/0");
    });

    it("lists weapons whose qualities open rule popovers", () => {
      renderCard({}, { npc, ruleLookup: rules });
      const card = within(screen.getByRole("article"));
      expect(card.getByRole("listitem")).toHaveTextContent(
        "Spear · Dégâts 6 (Pierce 2)",
      );
      fireEvent.click(card.getByRole("button", { name: "Pierce 2" }));
      expect(screen.getByRole("dialog", { name: "Pierce" })).toHaveTextContent(
        "No soak.",
      );
    });

    it("still renders when the NPC is no longer loaded", () => {
      renderCard();
      expect(screen.getByRole("article")).toHaveTextContent("Sbire");
    });
  });

  describe("conditions", () => {
    const states: RuleEntry[] = [
      {
        id: "staggered",
        name: { fr: "Chancelant", en: "Staggered" },
        description: { fr: "Pas d’action.", en: "No action." },
      },
      { id: "disoriented", name: "Disoriented", description: "Setback." },
    ];
    const ruleLookup = createRuleLookup({
      states: { type: "states", label: "États", entries: states },
    });
    const conditionProps = { states, ruleLookup };

    it("lists every state in the current Language and adds the chosen one", () => {
      const { props } = renderCard({}, conditionProps);
      const select = screen.getByRole("combobox", { name: "+ État" });
      expect(
        within(select)
          .getAllByRole("option")
          .map((o) => o.textContent),
      ).toEqual(["+ État", "Chancelant", "Disoriented"]);
      fireEvent.change(select, { target: { value: "staggered" } });
      expect(props.onConditionAdd).toHaveBeenCalledWith("staggered");
    });

    it("can't add a state already present twice", () => {
      renderCard({ conditions: ["staggered"] }, conditionProps);
      const select = screen.getByRole("combobox", { name: "+ État" });
      expect(
        within(select)
          .getAllByRole("option")
          .map((o) => o.textContent),
      ).toEqual(["+ État", "Disoriented"]);
    });

    it("opens the rule popover from the tag and removes with the cross", () => {
      const { props } = renderCard(
        { conditions: ["staggered"] },
        conditionProps,
      );
      fireEvent.click(screen.getByRole("button", { name: "Chancelant" }));
      expect(
        screen.getByRole("dialog", { name: "Chancelant" }),
      ).toHaveTextContent("Pas d’action.");
      fireEvent.click(
        screen.getByRole("button", { name: "Retirer l’état Chancelant" }),
      );
      expect(props.onConditionRemove).toHaveBeenCalledWith("staggered");
    });
  });

  it("ticks the Token and dims the card once the Combatant acted, apart from Hors de combat", () => {
    renderCard({}, { acted: true });
    expect(screen.getByRole("article")).toHaveAttribute("data-acted", "true");
    expect(screen.getByLabelText("A joué")).toBeVisible();
    expect(screen.queryByText("Hors de combat")).toBeNull();
  });

  it("shows no tick before acting", () => {
    renderCard();
    expect(screen.queryByLabelText("A joué")).toBeNull();
  });

  it("shows Joue only when the Combatant can fill the slot", () => {
    const onPlay = vi.fn<() => void>();
    const { rerender, props } = renderCard({}, { onPlay });
    fireEvent.click(screen.getByRole("button", { name: /^Joue/ }));
    expect(onPlay).toHaveBeenCalledTimes(1);
    rerender(<CombatantCard {...props} onPlay={undefined} />);
    expect(screen.queryByRole("button", { name: /^Joue/ })).toBeNull();
  });
});
