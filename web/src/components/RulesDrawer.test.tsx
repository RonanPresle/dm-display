import type { SharedRules } from "@dm-display/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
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
const QUALITIES = category("quality", "Qualities", [
  ["Pierce", "Ignores soak"],
  ["Burn", "Fire damage"],
]);
const STATES = category("state", "States", [
  ["Stunned", "No **hit** <script>x</script>"],
]);
const RULES: SharedRules = { state: STATES, quality: QUALITIES };

const renderDrawer = (rules = RULES, onClose = vi.fn<() => void>()) =>
  render(<RulesDrawer rules={rules} error={null} onClose={onClose} />);
const dialog = () => screen.getByRole("dialog", { name: "Règles" });
const button = (name: string) => screen.getByRole("button", { name });
const searchBox = () =>
  screen.getByRole("searchbox", { name: "Rechercher des règles" });
const ruleTitles = () =>
  screen.queryAllByRole("heading", { level: 3 }).map((el) => el.textContent);

describe("RulesDrawer", () => {
  it("renders sorted rules, safe markdown, and focuses the drawer on mount", () => {
    render(<button type="button">Open</button>);
    button("Open").focus();
    const { unmount } = renderDrawer();
    expect(dialog()).toHaveFocus();
    expect(searchBox()).toHaveAttribute(
      "placeholder",
      "Rechercher par nom ou description…",
    );
    expect(dialog()).toHaveAttribute("aria-modal", "true");
    expect(ruleTitles()).toEqual(["Burn", "Pierce", "Stunned"]);
    expect(dialog().querySelector("strong")).toHaveTextContent("hit");
    expect(dialog().querySelector("script")).toBeNull();
    expect(dialog()).toHaveTextContent("<script>x</script>");
    expect(dialog()).toHaveTextContent("Qualities");
    expect(dialog()).toHaveTextContent("States");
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

  it("filters rules live by name and description case-insensitively", () => {
    renderDrawer();
    fireEvent.change(searchBox(), { target: { value: "  PIER " } });
    expect(ruleTitles()).toEqual(["Pierce"]);
    fireEvent.change(searchBox(), { target: { value: "FIRE" } });
    expect(ruleTitles()).toEqual(["Burn"]);
    fireEvent.change(searchBox(), { target: { value: "" } });
    expect(ruleTitles()).toEqual(["Burn", "Pierce", "Stunned"]);
  });

  it("shows Clear search button while query is non-empty and resets search", () => {
    renderDrawer();
    expect(
      screen.queryByRole("button", { name: "Effacer la recherche" }),
    ).not.toBeInTheDocument();
    fireEvent.change(searchBox(), { target: { value: "fire" } });
    expect(button("Effacer la recherche")).toHaveTextContent("Effacer");
    fireEvent.click(button("Effacer la recherche"));
    expect(searchBox()).toHaveValue("");
    expect(ruleTitles()).toEqual(["Burn", "Pierce", "Stunned"]);
    expect(
      screen.queryByRole("button", { name: "Effacer la recherche" }),
    ).not.toBeInTheDocument();
  });

  it("filters rules by type pill and tracks aria-pressed state", () => {
    renderDrawer();
    const filterGroup = screen.getByRole("group", {
      name: "Type de règle",
    });
    expect(filterGroup).toBeInTheDocument();
    expect(button("Tout")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(button("Qualities"));
    expect(button("Tout")).toHaveAttribute("aria-pressed", "false");
    expect(button("Qualities")).toHaveAttribute("aria-pressed", "true");
    expect(ruleTitles()).toEqual(["Burn", "Pierce"]);
    fireEvent.click(button("States"));
    expect(ruleTitles()).toEqual(["Stunned"]);
    fireEvent.click(button("Tout"));
    expect(button("Tout")).toHaveAttribute("aria-pressed", "true");
    expect(ruleTitles()).toEqual(["Burn", "Pierce", "Stunned"]);
  });

  it("shows no-match state when filters exclude all rules and resets via Clear filters", () => {
    renderDrawer();
    fireEvent.click(button("States"));
    fireEvent.change(searchBox(), { target: { value: "fire" } });
    expect(ruleTitles()).toEqual([]);
    expect(dialog()).toHaveTextContent("Aucune règle ne correspond au filtre.");
    fireEvent.click(button("Effacer les filtres"));
    expect(button("Tout")).toHaveAttribute("aria-pressed", "true");
    expect(searchBox()).toHaveValue("");
    expect(ruleTitles()).toEqual(["Burn", "Pierce", "Stunned"]);
  });

  it("falls back to All when selected category disappears on refresh", () => {
    const onClose = vi.fn<() => void>();
    const { rerender } = renderDrawer(RULES, onClose);
    fireEvent.click(button("Qualities"));
    expect(ruleTitles()).toEqual(["Burn", "Pierce"]);
    rerender(
      <RulesDrawer rules={{ state: STATES }} error={null} onClose={onClose} />,
    );
    expect(button("Tout")).toHaveAttribute("aria-pressed", "true");
    expect(ruleTitles()).toEqual(["Stunned"]);
  });

  it("supports a category with type slug 'all' without colliding with All pill", () => {
    const allCat = category("all", "Commun", [["Shared", "Common rule"]]);
    renderDrawer({ all: allCat, state: STATES });
    expect(button("Tout")).toHaveAttribute("aria-pressed", "true");
    expect(button("Commun")).toHaveAttribute("aria-pressed", "false");
    expect(ruleTitles()).toEqual(["Shared", "Stunned"]);
    fireEvent.click(button("Commun"));
    expect(button("Tout")).toHaveAttribute("aria-pressed", "false");
    expect(button("Commun")).toHaveAttribute("aria-pressed", "true");
    expect(ruleTitles()).toEqual(["Shared"]);
    fireEvent.click(button("Tout"));
    expect(button("Tout")).toHaveAttribute("aria-pressed", "true");
    expect(button("Commun")).toHaveAttribute("aria-pressed", "false");
    expect(ruleTitles()).toEqual(["Shared", "Stunned"]);
  });

  it("reads its controls in the screen Language", () => {
    render(
      <LanguageContext value="en">
        <RulesDrawer rules={RULES} error={null} onClose={vi.fn<() => void>()} />
      </LanguageContext>,
    );
    expect(screen.getByRole("dialog", { name: "Rules" })).toBeVisible();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search rules" }), {
      target: { value: "nothing" },
    });
    expect(screen.getByText("No rule matches the filter.")).toBeVisible();
    expect(button("Close rules")).toBeVisible();
    expect(button("All")).toHaveAttribute("aria-pressed", "true");
  });

  it("shows rules in the screen Language, marking French-only ones", () => {
    const rules: SharedRules = {
      state: {
        type: "state",
        label: "States",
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
    expect(screen.getByRole("heading", { name: "À terre" })).toHaveAttribute(
      "lang",
      "fr",
    );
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
