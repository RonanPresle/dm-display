import type { CriticalInjury, SharedRules } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { RULE_CHIP_STORAGE_KEY } from "../utils/ruleChipPrefs";
import type { RuleEditorTarget } from "../utils/ruleEditorTarget";
import type { RulesFocus } from "../utils/rulesFocus";
import { ruleLookupOf } from "../test/ruleLookup";
import { EMPTY_RULE_LOOKUP } from "../utils/ruleLookup";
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

const onOpenEditor = vi.fn<(target: RuleEditorTarget) => void>();

const drawer = (
  rules = RULES,
  criticalInjuries: CriticalInjury[] = [],
  ruleLookup = EMPTY_RULE_LOOKUP,
) => (
  <RulesDrawer
    focus={null}
    rules={rules}
    criticalInjuries={criticalInjuries}
    ruleLookup={ruleLookup}
    error={null}
    onClose={vi.fn<() => void>()}
    saved={null}
    onOpenEditor={onOpenEditor}
  />
);
const renderDrawer = (
  rules = RULES,
  onClose = vi.fn<() => void>(),
  criticalInjuries: CriticalInjury[] = [],
  ruleLookup = EMPTY_RULE_LOOKUP,
) =>
  render(
    <RulesDrawer
      focus={null}
      rules={rules}
      criticalInjuries={criticalInjuries}
      ruleLookup={ruleLookup}
      error={null}
      onClose={onClose}
      saved={null}
      onOpenEditor={onOpenEditor}
    />,
  );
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
    render(<LanguageContext value="en">{drawer()}</LanguageContext>);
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
    rerender(<LanguageContext value="en">{drawer(rules)}</LanguageContext>);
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

  describe("critical injuries block", () => {
    const TABLE: CriticalInjury[] = [
      {
        min: 1,
        max: 30,
        name: { fr: "Égratignure", en: "Minor Nick" },
        description: "1 strain",
        severity: "easy",
      },
      {
        min: 31,
        max: 150,
        name: "Dazed head",
        description: "[[states:r0|Stunned]] until healed",
        severity: "hard",
      },
      { min: 151, name: "Dead", description: "Dies" },
    ];
    const lookup = ruleLookupOf({
      states: STATES.entries,
      qualities: QUALITIES.entries,
    });
    const open = () => {
      fireEvent.click(chip("Blessures critiques"));
    };

    it("hides the chip without a table", () => {
      renderDrawer();
      expect(
        screen.queryByRole("radio", { name: "Blessures critiques" }),
      ).toBeNull();
    });

    it("shows the whole table, the last row as 151+", () => {
      renderDrawer(RULES, vi.fn<() => void>(), TABLE, lookup);
      open();
      const table = screen.getByRole("table", {
        name: "Table des blessures critiques",
      });
      expect(table).toHaveTextContent("01–30");
      expect(table).toHaveTextContent("151+");
      expect(dialog()).toHaveTextContent("3 blessures critiques");
    });

    it("shifts the highlighted row by 10 per critical already suffered", () => {
      renderDrawer(RULES, vi.fn<() => void>(), TABLE, lookup);
      open();
      fireEvent.change(screen.getByRole("textbox", { name: "Jet d100" }), {
        target: { value: "25" },
      });
      const current = () =>
        screen
          .getAllByRole("row")
          .filter((r) => r.getAttribute("aria-current") === "true");
      expect(current()[0]).toHaveTextContent("Égratignure");
      fireEvent.click(button("Une critique de plus"));
      fireEvent.click(button("Une critique de plus"));
      expect(current()[0]).toHaveTextContent("Dazed head");
      expect(dialog()).toHaveTextContent("Total 45");
    });

    it("searches name and description only, not roll ranges", () => {
      renderDrawer(RULES, vi.fn<() => void>(), TABLE, lookup);
      open();
      fireEvent.change(searchBox(), { target: { value: "151" } });
      expect(
        screen.getByText("Aucune règle ne correspond au filtre."),
      ).toBeVisible();
      fireEvent.change(searchBox(), { target: { value: "minor nick" } });
      expect(dialog()).toHaveTextContent("1 blessure critique");
    });

    it("opens a Condition popover from a row text", () => {
      renderDrawer(RULES, vi.fn<() => void>(), TABLE, lookup);
      open();
      fireEvent.click(screen.getByRole("button", { name: "Stunned" }));
      expect(screen.getByRole("dialog", { name: "Stunned" })).toBeVisible();
    });

    it("reads in English", () => {
      render(
        <LanguageContext value="en">
          {drawer(RULES, TABLE, lookup)}
        </LanguageContext>,
      );
      fireEvent.click(screen.getByRole("radio", { name: "Critical injuries" }));
      expect(screen.getByText("Minor Nick")).toBeVisible();
      expect(screen.getByText("Severity")).toBeVisible();
    });
  });
});

describe("RulesDrawer go-to", () => {
  const renderFocused = (language: "fr" | "en" = "fr") =>
    render(
      <LanguageContext value={language}>
        <RulesDrawer
          focus={{ type: "qualities", id: "r1" }}
          rules={{
            states: STATES,
            qualities: {
              ...QUALITIES,
              entries: [
                { id: "r0", name: "Pierce", description: "Ignores soak" },
                {
                  id: "r1",
                  name: { fr: "Brûlure", en: "Burn" },
                  description: "Fire damage",
                },
              ],
            },
          }}
          criticalInjuries={[]}
          ruleLookup={EMPTY_RULE_LOOKUP}
          error={null}
          onClose={vi.fn<() => void>()}
          saved={null}
          onOpenEditor={onOpenEditor}
        />
      </LanguageContext>,
    );
  const card = (name: string) =>
    screen.getByRole("heading", { level: 3, name }).closest("article");

  it("opens on the entry's chip with its name searched and accent-bordered", () => {
    localStorage.setItem(RULE_CHIP_STORAGE_KEY, "states");
    renderFocused();
    expect(chip("Qualités")).toBeChecked();
    expect(searchBox()).toHaveValue("Brûlure");
    expect(card("Brûlure")).toHaveAttribute("data-highlighted", "true");
  });

  it("searches the name in the current Language", () => {
    renderFocused("en");
    expect(screen.getByRole("searchbox", { name: "Search rules" })).toHaveValue(
      "Burn",
    );
  });

  it("drops the highlight on a search edit", () => {
    renderFocused();
    fireEvent.change(searchBox(), { target: { value: "r" } });
    expect(card("Brûlure")).not.toHaveAttribute("data-highlighted");
  });

  it("drops the highlight when the chip changes", () => {
    renderFocused();
    fireEvent.click(chip("États"));
    fireEvent.click(chip("Qualités"));
    expect(card("Brûlure")).not.toHaveAttribute("data-highlighted");
  });
});

describe("RulesDrawer rule origin", () => {
  const official = { id: "o", name: "Officielle", description: "Texte." };
  const custom = { id: "c", name: "Atelier", description: "Table." };
  const rules: SharedRules = {
    states: {
      type: "states",
      label: "États",
      entries: [{ ...official, source: "core" }, custom],
    },
    qualities: {
      type: "qualities",
      label: "Qualités",
      entries: [{ ...official, source: "realms-of-terrinoth" }, custom],
    },
    skills: {
      type: "skills",
      label: "Compétences",
      entries: [{ ...official, source: "core" }, custom],
    },
  };
  const lookup = ruleLookupOf({
    skills: [
      {
        id: "o",
        name: "Officielle",
        characteristic: "brawn",
        source: "core",
      },
      { id: "c", name: "Atelier", characteristic: "presence" },
    ],
  });
  const card = (name: string) =>
    screen.getByRole("heading", { level: 3, name }).closest("article");

  it.each([
    ["fr", "États", "Livre de base", "Maison"],
    ["fr", "Qualités", "Royaumes de Terrinoth", "Maison"],
    ["fr", "Compétences", "Livre de base", "Maison"],
    ["en", "États", "Core Rulebook", "Homebrew"],
    ["en", "Qualités", "Realms of Terrinoth", "Homebrew"],
    ["en", "Compétences", "Core Rulebook", "Homebrew"],
  ] as const)(
    "in %s, %s: Custom shows the badge, Official its book",
    (language, chipName, book, badge) => {
      render(
        <LanguageContext value={language}>
          {drawer(rules, [], lookup)}
        </LanguageContext>,
      );
      fireEvent.click(chip(chipName));
      expect(card("Atelier")).toHaveTextContent(badge);
      expect(card("Atelier")).not.toHaveTextContent(book);
      expect(card("Officielle")).toHaveTextContent(book);
      expect(card("Officielle")).not.toHaveTextContent(badge);
    },
  );
});

describe("RulesDrawer Skill folding", () => {
  const skills = {
    type: "skills",
    label: "Compétences",
    entries: [
      {
        id: "athletics",
        name: "Athlétisme",
        description: "Courir et grimper.",
        source: "core" as const,
      },
      { id: "cool", name: "Sang-froid", description: "Garder son calme." },
    ],
  };
  const rules: SharedRules = { states: STATES, skills };
  const lookup = ruleLookupOf({
    skills: [
      {
        id: "athletics",
        name: "Athlétisme",
        characteristic: "brawn",
        source: "core",
      },
      { id: "cool", name: "Sang-froid", characteristic: "presence" },
    ],
  });
  const renderSkills = (focus: RulesFocus | null = null) => {
    localStorage.setItem(RULE_CHIP_STORAGE_KEY, "skills");
    return render(
      <RulesDrawer
        focus={focus}
        rules={rules}
        criticalInjuries={[]}
        ruleLookup={lookup}
        error={null}
        onClose={vi.fn<() => void>()}
        saved={null}
        onOpenEditor={onOpenEditor}
      />,
    );
  };
  const toggle = (name: string) => screen.getByRole("button", { name });

  it("folds Skill cards: name, characteristic and origin shown, description hidden", () => {
    renderSkills();
    const athletics = toggle("Athlétisme");
    expect(athletics).toHaveAttribute("aria-expanded", "false");
    expect(athletics).toHaveTextContent("Vigueur");
    expect(athletics).toHaveTextContent("Livre de base");
    expect(toggle("Sang-froid")).toHaveTextContent("Maison");
    expect(screen.queryByText("Courir et grimper.")).toBeNull();
    expect(screen.queryByText("Garder son calme.")).toBeNull();
  });

  it("unfolds on a header click, several at once, and folds back", () => {
    renderSkills();
    fireEvent.click(toggle("Athlétisme"));
    expect(toggle("Athlétisme")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Courir et grimper.")).toBeVisible();
    fireEvent.click(toggle("Sang-froid"));
    expect(screen.getByText("Courir et grimper.")).toBeVisible();
    expect(screen.getByText("Garder son calme.")).toBeVisible();
    fireEvent.click(toggle("Athlétisme"));
    expect(toggle("Athlétisme")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Courir et grimper.")).toBeNull();
  });

  it("names the toggle and its heading by the Skill name, its tags as the description", () => {
    renderSkills();
    expect(
      screen.getByRole("heading", { level: 3, name: "Athlétisme" }),
    ).toBeInTheDocument();
    expect(toggle("Athlétisme")).toHaveAccessibleDescription(
      /Compétence.*Vigueur.*Livre de base/,
    );
  });

  it("toggles from the keyboard with Enter and Space", async () => {
    renderSkills();
    const user = userEvent.setup();
    toggle("Athlétisme").focus();
    await user.keyboard("{Enter}");
    expect(toggle("Athlétisme")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Courir et grimper.")).toBeVisible();
    await user.keyboard(" ");
    expect(toggle("Athlétisme")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Courir et grimper.")).toBeNull();
  });

  it("folds a Skill missing from the lookup, with its origin", () => {
    localStorage.setItem(RULE_CHIP_STORAGE_KEY, "skills");
    render(
      <RulesDrawer
        focus={null}
        rules={rules}
        criticalInjuries={[]}
        ruleLookup={EMPTY_RULE_LOOKUP}
        error={null}
        onClose={vi.fn<() => void>()}
        saved={null}
        onOpenEditor={onOpenEditor}
      />,
    );
    expect(toggle("Athlétisme")).toHaveAttribute("aria-expanded", "false");
    expect(toggle("Athlétisme")).toHaveAccessibleDescription(/Livre de base/);
    expect(screen.queryByText("Courir et grimper.")).toBeNull();
  });

  it("opens the go-to Skill unfolded", () => {
    renderSkills({ type: "skills", id: "cool" });
    expect(toggle("Sang-froid")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Garder son calme.")).toBeVisible();
  });

  it("folds the cards again after a chip round trip", () => {
    renderSkills();
    fireEvent.click(toggle("Athlétisme"));
    fireEvent.click(chip("États"));
    fireEvent.click(chip("Compétences"));
    expect(toggle("Athlétisme")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Courir et grimper.")).toBeNull();
  });

  it("keeps a Skill matching only by description folded", () => {
    renderSkills();
    fireEvent.change(searchBox(), { target: { value: "calme" } });
    expect(toggle("Sang-froid")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: "Athlétisme" })).toBeNull();
    expect(screen.queryByText("Garder son calme.")).toBeNull();
  });

  it.each([
    ["États", "Loses a maneuver"],
    ["Qualités", "Ignores soak"],
  ])("leaves %s unfolded", (chipName, description) => {
    localStorage.setItem(RULE_CHIP_STORAGE_KEY, "skills");
    render(drawer({ ...RULES, skills }, [], lookup));
    fireEvent.click(chip(chipName));
    expect(screen.getByText(description)).toBeVisible();
    expect(screen.queryByRole("button", { expanded: false })).toBeNull();
  });
});

describe("RulesDrawer editor actions", () => {
  const MIXED: SharedRules = {
    states: {
      type: "states",
      label: "États",
      entries: [
        { id: "dazed", name: "Sonné", description: "x", source: "core" },
        { id: "mine", name: "Trempé", description: "y" },
      ],
    },
  };
  const card = (name: string) =>
    within(screen.getByRole("heading", { name }).closest("article")!);

  beforeEach(() => onOpenEditor.mockClear());

  it("offers Edit on Custom cards only, and Duplicate on all", async () => {
    renderDrawer(MIXED);
    expect(
      card("Sonné").queryByRole("button", { name: "Modifier Sonné" }),
    ).not.toBeInTheDocument();
    await userEvent.click(button("Modifier Trempé"));
    await userEvent.click(button("Dupliquer Sonné en règle maison"));
    await userEvent.click(button("+ Nouvel état"));
    expect(onOpenEditor.mock.calls.map(([target]) => target)).toEqual([
      { mode: "edit", kind: "states", id: "mine" },
      { mode: "create", kind: "states", sourceId: "dazed" },
      { mode: "create", kind: "states", sourceId: null },
    ]);
  });

  it("offers no action on the Critical injury table", async () => {
    renderDrawer(MIXED, undefined, [
      {
        min: 1,
        name: "Entaille",
        description: "Saigne.",
        severity: "easy",
      },
    ]);
    await userEvent.click(chip("Blessures critiques"));
    expect(
      screen.queryByRole("button", { name: /Modifier|Dupliquer|^\+/ }),
    ).not.toBeInTheDocument();
  });
});
