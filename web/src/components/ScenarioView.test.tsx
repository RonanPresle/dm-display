import type { NpcRecord } from "@dm-display/shared";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
  npcs: NpcRecord[] = [],
  onPortraitClick: (src: string) => void = () => {},
) =>
  render(
    <LanguageContext value={language}>
      <ScenarioView
        world={world}
        state={state}
        ruleLookup={ruleLookup}
        npcs={npcs}
        onPortraitClick={onPortraitClick}
      />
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

const npc = (stem: string, name: string, portrait?: string) =>
  ({
    id: `eldoria/${stem}`,
    world: "eldoria",
    filename: `${stem}.json`,
    type: "rival",
    name: { fr: name, en: name },
    portrait,
  }) as unknown as NpcRecord;
const GUARD = npc("city-guard", "Garde", "guard.png");
const MAGE = npc("mage", "Mage");
const MD =
  "Voir [[npcs:mage|le mage]] puis [[npcs:city-guard]], [[npcs:ghost]].";

describe("ScenarioView References column", () => {
  let scrolled: Element[];
  beforeEach(() => {
    localStorage.clear();
    scrolled = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const view = (md = MD, onZoom: (src: string) => void = () => {}) =>
    renderView(
      "eldoria",
      ok(md),
      "fr",
      EMPTY_RULE_LOOKUP,
      [GUARD, MAGE],
      onZoom,
    );

  it("lists the cited NPCs in order of first mention, skipping unresolved ones", () => {
    view();
    const names = screen
      .getAllByRole("listitem")
      .map((li) => li.querySelector("span")?.textContent);
    expect(names).toEqual(["Mage", "Garde"]);
    expect(screen.queryByRole("button", { name: "ghost" })).toBeNull();
    expect(screen.getByText(/ghost/)).toBeVisible();
  });

  it("has no column nor toggle when nothing is cited", () => {
    view("Rien à citer.");
    expect(screen.queryByRole("region", { name: "Références" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Références" })).toBeNull();
  });

  it("hides and shows the column, remembering the choice", () => {
    const { unmount } = view();
    fireEvent.click(screen.getByRole("button", { name: "Références" }));
    expect(screen.queryByRole("region", { name: "Références" })).toBeNull();
    unmount();
    view();
    expect(screen.queryByRole("region", { name: "Références" })).toBeNull();
  });

  it("opens the hidden column from a body link, scrolls to the entry and highlights it for 2 s", () => {
    view();
    fireEvent.click(screen.getByRole("button", { name: "Références" }));
    fireEvent.click(screen.getByRole("button", { name: "le mage" }));
    const entry = screen.getByText("Mage").closest("li");
    expect(entry).not.toBeNull();
    expect(scrolled).toContain(entry);
    expect(entry?.className).toContain("bg-accent-100");
    act(() => void vi.advanceTimersByTime(1999));
    expect(entry?.className).toContain("bg-accent-100");
    act(() => void vi.advanceTimersByTime(1));
    expect(entry?.className).not.toContain("bg-accent-100");
  });

  it("scrolls the body to the first mention from the entry's button", () => {
    view();
    fireEvent.click(
      screen.getByRole("button", { name: "Aller à la mention de Garde" }),
    );
    expect(scrolled.at(-1)).toBe(
      screen.getByRole("button", { name: "city-guard" }),
    );
  });

  it("zooms the portrait", () => {
    const onZoom = vi.fn<(src: string) => void>();
    view(MD, onZoom);
    fireEvent.click(
      screen.getByRole("button", { name: "Agrandir le portrait de Garde" }),
    );
    expect(onZoom).toHaveBeenCalledWith("/api/worlds/eldoria/images/guard.png");
  });

  it("starts hidden below 1200px and opens as a drawer closed by its button", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    view();
    expect(screen.queryByRole("region", { name: "Références" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Références" }));
    expect(screen.getByRole("region", { name: "Références" })).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "Fermer les références" }),
    );
    expect(screen.queryByRole("region", { name: "Références" })).toBeNull();
  });
});

describe("ScenarioView table of contents", () => {
  const MD = "# Title\n\n## Act one\n\ntext\n\n### Scene\n\n## Act two\n\nmore";
  let scrolled: Element[];
  let tops: Record<string, number>;
  beforeEach(() => {
    scrolled = [];
    tops = {};
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    Element.prototype.getBoundingClientRect = function (this: Element) {
      const top = tops[this.getAttribute("data-anchor") ?? ""] ?? 0;
      return { top } as DOMRect;
    };
  });
  const mount = (world: string, state: ScenarioState) => (
    <LanguageContext value="fr">
      <div role="tabpanel">
        <ScenarioView
          world={world}
          state={state}
          ruleLookup={EMPTY_RULE_LOOKUP}
          npcs={[]}
          onPortraitClick={() => {}}
        />
      </div>
    </LanguageContext>
  );
  const toc = () => screen.getByRole("navigation", { name: "Sommaire" });
  const panel = () => screen.getByRole("tabpanel");

  it("lists h2 and h3 headings, not the h1", () => {
    render(mount("eldoria", ok(MD)));
    expect(
      within(toc())
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["Act one", "Scene", "Act two"]);
  });

  it("is empty when there is no Scenario", () => {
    render(mount("eldoria", { kind: "absent" }));
    expect(within(toc()).queryAllByRole("button")).toHaveLength(0);
  });

  it("highlights the first section, then the one the reader reached", () => {
    tops = { a3: 100, a7: 400, a9: 900 };
    render(mount("eldoria", ok(MD)));
    const current = () =>
      within(toc()).getByRole("button", { current: "location" }).textContent;
    expect(current()).toBe("Act one");
    tops = { a3: -500, a7: 60, a9: 61 };
    fireEvent.scroll(panel());
    expect(current()).toBe("Scene");
  });

  it("scrolls smoothly to the section on click and highlights it", () => {
    render(mount("eldoria", ok(MD)));
    fireEvent.click(within(toc()).getByRole("button", { name: "Act two" }));
    expect(scrolled).toHaveLength(1);
    expect(scrolled[0]).toHaveTextContent("Act two");
    expect(
      within(toc()).getByRole("button", { current: "location" }),
    ).toHaveTextContent("Act two");
  });

  it("restores the scroll position of each World when switching back", () => {
    const { rerender } = render(mount("eldoria", ok(MD)));
    panel().scrollTop = 300;
    fireEvent.scroll(panel());
    rerender(mount("frostholm", ok(MD)));
    expect(panel().scrollTop).toBe(0);
    panel().scrollTop = 120;
    fireEvent.scroll(panel());
    rerender(mount("eldoria", ok(MD)));
    expect(panel().scrollTop).toBe(300);
    rerender(mount("frostholm", ok(MD)));
    expect(panel().scrollTop).toBe(120);
  });
});
