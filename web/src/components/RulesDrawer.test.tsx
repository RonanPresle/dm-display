import type { SharedRules } from "@dm-display/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { RULE_CHIP_STORAGE_KEY } from "../utils/ruleChipPrefs";
import { RulesDrawer } from "./RulesDrawer";

const category = (type: string, label: string, items: [string, string][]) => ({
  type,
  label,
  entries: items.map(([name, description], i) => ({
    id: `r${i}`,
    name,
    description,
  })),
});
const QUALITIES = category("qualities", "Qualités", [
  ["Pierce", "Ignores soak"],
  ["Burn", "Fire damage"],
]);
const STATES = category("states", "États", [
  ["Stunned", "No **hit** <script>x</script>"],
  ["Dazed", "Loses a maneuver"],
]);
const RULES: SharedRules = { states: STATES, qualities: QUALITIES };

const renderDrawer = (rules = RULES, onClose = vi.fn<() => void>()) =>
  render(<RulesDrawer rules={rules} error={null} onClose={onClose} />);
const dialog = () => screen.getByRole("dialog", { name: "Règles" });
const button = (name: string) => screen.getByRole("button", { name });
const chip = (name: string) => screen.getByRole("radio", { name });
const searchBox = () =>
  screen.getByRole("searchbox", { name: "Rechercher des règles" });
const ruleTitles = () =>
  screen.queryAllByRole("heading", { level: 3 }).map((el) => el.textContent);

beforeEach(() => localStorage.clear());

describe("RulesDrawer", () => {
  it("renders one block, safe markdown, and focuses the drawer on mount", () => {
    render(<button type="button">Open</button>);
    button("Open").focus();
    const { unmount } = renderDrawer();
    expect(dialog()).toHaveFocus();
    expect(searchBox()).toHaveAttribute(
      "placeholder",
      "Rechercher par nom ou description…",
    );
    expect(dialog()).toHaveAttribute("aria-modal", "true");
    expect(ruleTitles()).toEqual(["Dazed", "Stunned"]);
    expect(dialog().querySelector("strong")).toHaveTextContent("hit");
    expect(dialog().querySelector("script")).toBeNull();
    expect(dialog()).toHaveTextContent("<script>x</script>");
    expect(screen.getAllByText("État")).toHaveLength(2);
    unmount();
    expect(button("Open")).toHaveFocus();
  });

  it("shows empty state when no rules exist", () => {
    renderDrawer({});
    expect(dialog()).toHaveFocus();
    expect(dialog()).toHaveTextContent(
      "Aucune règle trouvée dans DATA_DIR/common/rules.",
    );
  });

  it.each([
    ["close button", () => fireEvent.click(button("Fermer les règles"))],
    ["backdrop click", () => fireEvent.click(dialog())],
  ])("dismisses via %s only", (_via, close) => {
    const onClose = vi.fn<() => void>();
    renderDrawer(RULES, onClose);
    fireEvent.click(screen.getByRole("heading", { name: "Règles" }));
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();
    close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("offers États and Qualités chips, with no Toutes chip", () => {
    renderDrawer();
    expect(
      screen.getAllByRole("radio").map((r) => r.closest("label")?.textContent),
    ).toEqual(["États", "Qualités"]);
    expect(screen.queryByRole("radio", { name: /tout/i })).toBeNull();
    expect(chip("États")).toBeChecked();
  });

  it("shows one block at a time and counts its entries", () => {
    renderDrawer();
    expect(dialog()).toHaveTextContent("2 états");
    fireEvent.click(chip("Qualités"));
    expect(ruleTitles()).toEqual(["Burn", "Pierce"]);
    expect(dialog()).toHaveTextContent("2 qualités");
    expect(screen.getAllByText("Qualité")).toHaveLength(2);
    fireEvent.click(chip("États"));
    expect(ruleTitles()).toEqual(["Dazed", "Stunned"]);
  });

  it("opens on États the first time, then on the last chip used", () => {
    const first = renderDrawer();
    expect(chip("États")).toBeChecked();
    fireEvent.click(chip("Qualités"));
    expect(localStorage.getItem(RULE_CHIP_STORAGE_KEY)).toBe("qualities");
    first.unmount();
    renderDrawer();
    expect(chip("Qualités")).toBeChecked();
    expect(ruleTitles()).toEqual(["Burn", "Pierce"]);
  });

  it("falls back to the first block when the stored one is empty", () => {
    localStorage.setItem(RULE_CHIP_STORAGE_KEY, "qualities");
    renderDrawer({ states: STATES });
    expect(chip("États")).toBeChecked();
    expect(ruleTitles()).toEqual(["Dazed", "Stunned"]);
    expect(localStorage.getItem(RULE_CHIP_STORAGE_KEY)).toBe("qualities");
  });

  it("searches only the selected block, by name and description", () => {
    renderDrawer();
    fireEvent.change(searchBox(), { target: { value: "  STUN " } });
    expect(ruleTitles()).toEqual(["Stunned"]);
    fireEvent.change(searchBox(), { target: { value: "maneuver" } });
    expect(ruleTitles()).toEqual(["Dazed"]);
    fireEvent.change(searchBox(), { target: { value: "fire" } });
    expect(ruleTitles()).toEqual([]);
    fireEvent.click(chip("Qualités"));
    expect(ruleTitles()).toEqual(["Burn"]);
  });

  it("clears the search from the filter bar and from the no-match state", () => {
    renderDrawer();
    expect(screen.queryByRole("button", { name: "Effacer" })).toBeNull();
    fireEvent.change(searchBox(), { target: { value: "zzz" } });
    expect(dialog()).toHaveTextContent("Aucune règle ne correspond au filtre.");
    fireEvent.click(screen.getAllByRole("button", { name: "Effacer" })[0]!);
    expect(searchBox()).toHaveValue("");
    expect(ruleTitles()).toEqual(["Dazed", "Stunned"]);
    fireEvent.change(searchBox(), { target: { value: "fire" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Effacer" })[1]!);
    expect(ruleTitles()).toEqual(["Dazed", "Stunned"]);
  });

  it("reads its controls in the screen Language", () => {
    render(
      <LanguageContext value="en">
        <RulesDrawer rules={RULES} error={null} onClose={vi.fn<() => void>()} />
      </LanguageContext>,
    );
    expect(screen.getByRole("dialog", { name: "Rules" })).toBeVisible();
    expect(chip("Qualités")).toBeVisible();
    expect(screen.getAllByText("Condition")).toHaveLength(2);
    expect(screen.getByRole("dialog", { name: "Rules" })).toHaveTextContent(
      "2 conditions",
    );
    fireEvent.change(screen.getByRole("searchbox", { name: "Search rules" }), {
      target: { value: "nothing" },
    });
    expect(screen.getByText("No rule matches the filter.")).toBeVisible();
    expect(button("Close rules")).toBeVisible();
  });

  it("shows rules in the screen Language, marking French-only ones", () => {
    const rules: SharedRules = {
      states: {
        type: "states",
        label: "États",
        entries: [
          {
            id: "stunned",
            name: { fr: "Sonné", en: "Stunned" },
            description: { fr: "Aucune action.", en: "No action." },
          },
          { id: "prone", name: "À terre", description: "Au sol." },
        ],
      },
    };
    const { rerender } = renderDrawer(rules);
    expect(ruleTitles()).toEqual(["À terre", "Sonné"]);
    expect(dialog()).not.toHaveTextContent("FR seul");
    rerender(
      <LanguageContext value="en">
        <RulesDrawer rules={rules} error={null} onClose={vi.fn<() => void>()} />
      </LanguageContext>,
    );
    expect(ruleTitles()).toEqual(["À terre", "Stunned"]);
    expect(screen.getByText("No action.")).toBeVisible();
    const prone = screen.getByRole("heading", { name: "À terre" });
    expect(prone.closest("article")).toHaveTextContent("FR only");
    expect(
      screen.getByRole("heading", { name: "Stunned" }).closest("article"),
    ).not.toHaveTextContent("only");
    expect(prone).toHaveAttribute("lang", "fr");
    expect(screen.getByText("Au sol.").closest("[lang]")).toHaveAttribute(
      "lang",
      "fr",
    );
    fireEvent.change(screen.getByRole("searchbox", { name: "Search rules" }), {
      target: { value: "sonné" },
    });
    expect(ruleTitles()).toEqual(["Stunned"]);
  });
});
