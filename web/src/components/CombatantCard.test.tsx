import { npcSchema, type NpcRecord, type RuleEntry } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CombatAction } from "../utils/combat";
import { COMBATANT_COLORS, type Combatant } from "../utils/combatState";
import { ruleLookupOf } from "../test/ruleLookup";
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
  extra: Partial<Omit<CombatantCardProps, "combatant">> = {},
) {
  const props: CombatantCardProps = {
    combatant: { ...BASE, ...overrides },
    dispatch: vi.fn<(action: CombatAction) => void>(),
    ...extra,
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
    expect(props.dispatch).toHaveBeenCalledWith({
      type: "wounds",
      id: "c1",
      value: 1,
    });
    rerender(<CombatantCard {...props} combatant={{ ...BASE, wounds: 3 }} />);
    expect(dec).toBeEnabled();
    fireEvent.click(dec);
    expect(props.dispatch).toHaveBeenCalledWith({
      type: "wounds",
      id: "c1",
      value: 2,
    });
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
    expect(props.dispatch).toHaveBeenLastCalledWith({
      type: "wounds",
      id: "c1",
      value: 10,
    });
    expect(screen.queryByRole("spinbutton", { name: "Blessures" })).toBeNull();
  });

  it("commits the typed value on blur and clamps negatives to 0", () => {
    const { props } = renderCard({ wounds: 3 });
    fireEvent.click(screen.getByRole("button", { name: "Blessures" }));
    fireEvent.change(screen.getByRole("spinbutton", { name: "Blessures" }), {
      target: { value: "-4" },
    });
    fireEvent.blur(screen.getByRole("spinbutton", { name: "Blessures" }));
    expect(props.dispatch).toHaveBeenLastCalledWith({
      type: "wounds",
      id: "c1",
      value: 0,
    });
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
    expect(props.dispatch).not.toHaveBeenCalled();
  });

  it("disables + at twice the threshold", () => {
    renderCard({ wounds: 10, woundThreshold: 5 });
    expect(
      screen.getByRole("button", { name: "Augmenter les blessures" }),
    ).toBeDisabled();
  });

  it.each([
    [0, "0%", "false"],
    [5, "100%", "false"],
    [6, "100%", "true"],
    [10, "100%", "true"],
  ])(
    "fills the bar to the threshold and flags it past: %i wounds of 5",
    (wounds, width, over) => {
      const { container } = renderCard({ wounds, woundThreshold: 5 });
      const fill = container.querySelector<HTMLElement>("[data-over]");
      expect(fill?.style.width).toBe(width);
      expect(fill).toHaveAttribute("data-over", over);
    },
  );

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
    expect(props.dispatch).toHaveBeenCalledWith({
      type: "strain",
      id: "c1",
      value: 3,
    });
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
    expect(props.dispatch).not.toHaveBeenCalled();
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
        .map((b) => b.getAttribute("aria-label") ?? b.textContent),
    ).toEqual([
      "Orange",
      "Violet",
      "Vert",
      "Jaune",
      "Rose",
      "Blanc",
      "Bleu",
      "Marron",
      "Aucune couleur",
    ]);
    expect(
      within(group).getByRole("button", { name: "Aucune couleur" }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(group).getByRole("button", { name: "Bleu" }));
    expect(props.dispatch).toHaveBeenCalledWith({
      type: "color",
      id: "c1",
      color: "blue",
    });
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
    expect(props.dispatch).toHaveBeenCalledWith({
      type: "color",
      id: "c1",
      color: null,
    });
  });

  it("draws the Token disc in its colour, dashed when it has none", () => {
    const { props, rerender } = renderCard({ color: null });
    const article = screen.getByRole("article");
    const token = screen.getByRole("button", {
      name: "Jeton 2 : choisir la couleur",
    });
    expect(article).not.toHaveAttribute("data-color");
    expect(token.style.border).toContain("dashed");
    expect(article).toHaveStyle({ boxShadow: "none" });

    rerender(
      <CombatantCard {...props} combatant={{ ...BASE, color: "green" }} />,
    );
    expect(article).toHaveAttribute("data-color", "green");
    expect(token).toHaveStyle({ backgroundColor: "rgb(42, 157, 63)" });
    expect(token.style.border).not.toContain("dashed");
    expect(article.style.boxShadow).toMatch(/rgb\(42, 157, 63\).*inset/);
  });

  it("dims an incapacitated card while keeping controls enabled", () => {
    const { props, rerender } = renderCard({ wounds: 5, woundThreshold: 5 });
    const article = screen.getByRole("article");
    expect(article).toHaveAttribute("data-incapacitated", "false");
    expect(article).toHaveStyle({ opacity: "1" });

    rerender(
      <CombatantCard
        {...props}
        combatant={{ ...BASE, wounds: 6, woundThreshold: 5 }}
      />,
    );
    expect(article).toHaveAttribute("data-incapacitated", "true");
    expect(article).toHaveStyle({ opacity: "0.7" });
    const dec = screen.getByRole("button", { name: "Diminuer les blessures" });
    expect(dec).toBeEnabled();
    fireEvent.click(dec);
    expect(props.dispatch).toHaveBeenCalledWith({
      type: "wounds",
      id: "c1",
      value: 5,
    });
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
    expect(screen.getByRole("heading")).toHaveClass("line-through");
  });

  it("removes the Combatant with the remove button", () => {
    const { props } = renderCard();
    fireEvent.click(
      screen.getByRole("button", { name: "Retirer City Guard (2)" }),
    );
    expect(props.dispatch).toHaveBeenCalledWith({ type: "remove", id: "c1" });
  });

  it("renders selectable title button and highlights card when selected", () => {
    const { props, rerender } = renderCard({}, { selected: false });
    const article = screen.getByRole("article");
    const heading = screen.getByRole("heading", { name: "City Guard (2)" });
    const titleBtn = within(heading).getByRole("button", {
      name: "City Guard (2)",
    });
    expect(titleBtn).toHaveAttribute("aria-pressed", "false");
    expect(article).not.toHaveClass("border-accent");
    fireEvent.click(titleBtn);
    expect(props.dispatch).toHaveBeenCalledWith({ type: "select", id: "c1" });

    rerender(<CombatantCard {...props} selected />);
    expect(titleBtn).toHaveAttribute("aria-pressed", "true");
    expect(article).toHaveClass("border-accent");
  });

  it("selects from a click anywhere on the card, but not from its controls", () => {
    const dispatch = vi.fn<(action: CombatAction) => void>();
    renderCard({}, { dispatch });
    fireEvent.click(screen.getByText("Blessures"));
    fireEvent.click(
      screen.getByRole("button", { name: "Augmenter les blessures" }),
    );
    fireEvent.click(screen.getByRole("combobox", { name: "+ État" }));
    expect(dispatch.mock.calls).toEqual([
      [{ type: "select", id: "c1" }],
      [{ type: "wounds", id: "c1", value: 1 }],
    ]);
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
    const rules = ruleLookupOf({
      qualities: [{ id: "pierce", name: "Pierce", description: "No soak." }],
    });

    it("shows the type and the quick stats", () => {
      renderCard({}, { npc });
      const card = screen.getByRole("article");
      expect(card).toHaveTextContent("Sbire");
      for (const stat of ["Enc. 4", "Déf. 1/0", "Vig. 3", "Agi. 2", "Vol. 2"])
        expect(card).toHaveTextContent(stat);
    });

    it("lists weapons whose qualities open rule popovers", () => {
      renderCard({}, { npc, ruleLookup: rules });
      const card = within(screen.getByRole("article"));
      expect(card.getByRole("listitem")).toHaveTextContent(
        /^Spear · melee · Dégâts 6 · .+ \(Pierce 2\)$/,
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
    const ruleLookup = ruleLookupOf({ states });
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
      expect(props.dispatch).toHaveBeenCalledWith({
        type: "addCondition",
        id: "c1",
        condition: "staggered",
      });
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
      expect(props.dispatch).toHaveBeenCalledWith({
        type: "removeCondition",
        id: "c1",
        condition: "staggered",
      });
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
    const { rerender, props } = renderCard({}, { playable: true });
    fireEvent.click(screen.getByRole("button", { name: /^Joue/ }));
    expect(props.dispatch).toHaveBeenCalledWith({
      type: "fill",
      combatantId: "c1",
    });
    rerender(<CombatantCard {...props} playable={false} />);
    expect(screen.queryByRole("button", { name: /^Joue/ })).toBeNull();
  });

  it("highlights Critique only when the Combatant owes a Critical injury", () => {
    const { rerender, props } = renderCard({ type: "nemesis" });
    expect(screen.getByRole("button", { name: "Critique" })).toBeVisible();
    rerender(<CombatantCard {...props} critDue />);
    expect(screen.getByRole("button", { name: "Critique due" })).toBeVisible();
  });
});
