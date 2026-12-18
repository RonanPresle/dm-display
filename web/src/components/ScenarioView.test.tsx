import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import {
  createRuleLookup,
  EMPTY_RULE_LOOKUP,
  type RuleLookup,
} from "../utils/ruleLookup";
import type { ScenarioState } from "../utils/scenarioCache";
import { ScenarioView } from "./ScenarioView";

const ok = (markdown: string): ScenarioState => ({
  kind: "ok",
  markdown,
  warnings: [],
});
const renderView = (
  world: string,
  state: ScenarioState,
  language: "fr" | "en" = "fr",
  ruleLookup: RuleLookup = EMPTY_RULE_LOOKUP,
) =>
  render(
    <LanguageContext value={language}>
      <ScenarioView world={world} state={state} ruleLookup={ruleLookup} />
    </LanguageContext>,
  );

describe("ScenarioView", () => {
  it("asks to pick a World on All worlds, beside an empty table of contents", () => {
    renderView("", { kind: "pickWorld" });
    expect(
      screen.getByText("Choisissez un monde pour afficher son scénario."),
    ).toBeVisible();
    const toc = screen.getByRole("navigation", { name: "Sommaire" });
    expect(toc).toHaveTextContent("Tous les mondes · Sommaire");
    expect(within(toc).queryAllByRole("button")).toHaveLength(0);
  });

  it("says a World has no scenario.md, in both Languages", () => {
    const { unmount } = renderView("frostholm", { kind: "absent" });
    expect(screen.getByText("Aucun scenario.md dans ce monde.")).toBeVisible();
    unmount();
    renderView("frostholm", { kind: "absent" }, "en");
    expect(screen.getByText("No scenario.md in this world.")).toBeVisible();
  });

  it("shows a failed request inside the Page", () => {
    renderView("eldoria", {
      kind: "error",
      error: { code: "internalError", params: {} },
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Scénario indisponible",
    );
  });

  it("shows a loading note while the Scenario is fetched", () => {
    renderView("eldoria", { kind: "loading" });
    expect(screen.getByText("Chargement du scénario…")).toBeVisible();
  });

  it("renders GFM elements and never translates the content", () => {
    const md = [
      "# Title",
      "## Act one",
      "### Scene",
      "Some **bold** and *italic* text.",
      "> A quote",
      "| a | b |\n|---|---|\n| 1 | 2 |",
      "- plain",
    ].join("\n\n");
    renderView("eldoria", ok(md), "en");
    expect(
      screen.getByRole("heading", { level: 1, name: "Title" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 2, name: "Act one" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 3, name: "Scene" }),
    ).toBeVisible();
    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(screen.getByRole("table")).toBeVisible();
    expect(screen.getByText("A quote")).toBeVisible();
    expect(screen.getByRole("listitem")).toHaveTextContent("plain");
  });

  it("escapes raw HTML and shows images as their alt text", () => {
    const { container } = renderView(
      "eldoria",
      ok("<b>raw</b>\n\n![A map of the keep](https://example.test/x.png)"),
    );
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
    expect(container).toHaveTextContent("<b>raw</b>");
    expect(screen.getByText("A map of the keep")).toBeVisible();
  });

  it("renders task lines as plain bullets", () => {
    const { container } = renderView("eldoria", ok("- [ ] todo\n- [x] done"));
    expect(container.querySelector("input")).toBeNull();
    const items = screen.getAllByRole("listitem");
    expect(items.map((i) => i.textContent?.trim())).toEqual(["todo", "done"]);
  });

  it("opens a popover for a rule reference", () => {
    const lookup = createRuleLookup({
      state: {
        type: "state",
        label: "States",
        entries: [
          {
            id: "stunned",
            name: { fr: "Étourdi", en: "Stunned" },
            description: { fr: "Hors d’état d’agir.", en: "Cannot act." },
          },
        ],
      },
    });
    renderView("eldoria", ok("The guard is [[state:stunned]]."), "en", lookup);
    fireEvent.click(screen.getByRole("button", { name: "Stunned" }));
    expect(screen.getByRole("dialog", { name: "Stunned" })).toHaveTextContent(
      "Cannot act.",
    );
  });
});
