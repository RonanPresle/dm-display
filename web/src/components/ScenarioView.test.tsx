import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { ruleLookupOf } from "../test/ruleLookup";
import type { ScenarioState } from "../utils/scenarioCache";
import type { Illustration } from "../utils/illustrationScope";
import { createFakeTimers } from "../test/fakeTimers";
import type { Timers } from "../utils/timers";
import { HIGHLIGHT_MS } from "../utils/scenarioReferences";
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
  onAddToCombat: (npc: NpcRecord, count: number) => void = () => {},
  illustrations: readonly Illustration[] | null = [],
  timers: Timers = createFakeTimers(),
) =>
  render(
    <LanguageContext value={language}>
      <ScenarioView
        world={world}
        state={state}
        ruleLookup={ruleLookup}
        npcs={npcs}
        illustrations={illustrations}
        onPortraitClick={onPortraitClick}
        onAddToCombat={onAddToCombat}
        timers={timers}
        active
        onSaved={() => {}}
      />
    </LanguageContext>,
  );

describe("ScenarioView", () => {
  it("keeps its DOM nodes across a re-render with identical props", () => {
    const state = ok("## Act\n\nSome text with [[states:staggered]].");
    const props = {
      world: "eldoria",
      state,
      ruleLookup: EMPTY_RULE_LOOKUP,
      npcs: [],
      illustrations: [],
      onPortraitClick: () => {},
      onAddToCombat: () => {},
      timers: createFakeTimers(),
      active: true,
      onSaved: () => {},
    };
    const tree = () => (
      <LanguageContext value="fr">
        <ScenarioView {...props} />
      </LanguageContext>
    );
    const { rerender } = render(tree());
    const paragraph = screen.getByText(/Some text with/);
    const heading = screen.getByRole("heading", { name: "Act" });
    rerender(tree());
    expect(screen.getByText(/Some text with/)).toBe(paragraph);
    expect(screen.getByRole("heading", { name: "Act" })).toBe(heading);
  });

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
    const lookup = ruleLookupOf({
      states: [
        {
          id: "stunned",
          name: { fr: "Étourdi", en: "Stunned" },
          description: { fr: "Hors d’état d’agir.", en: "Cannot act." },
        },
      ],
    });
    renderView("eldoria", ok("The guard is [[states:stunned]]."), "en", lookup);
    fireEvent.click(screen.getByRole("button", { name: "Stunned" }));
    expect(screen.getByRole("dialog", { name: "Stunned" })).toHaveTextContent(
      "Cannot act.",
    );
  });
});

const npc = (stem: string, name: string, portrait?: string): NpcRecord => ({
  ...npcSchema.parse({
    name: { fr: name, en: name },
    type: "rival",
    portrait,
    characteristics: {
      brawn: 3,
      agility: 2,
      intellect: 2,
      cunning: 2,
      willpower: 2,
      presence: 2,
    },
    soak: 4,
    woundThreshold: 12,
    defense: { melee: 0, ranged: 0 },
  }),
  id: `eldoria/${stem}`,
  world: "eldoria",
  filename: `${stem}.json`,
});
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
  const view = (
    md = MD,
    onZoom: (src: string) => void = () => {},
    onAdd: (npc: NpcRecord, count: number) => void = () => {},
    timers: Timers = createFakeTimers(),
  ) =>
    renderView(
      "eldoria",
      ok(md),
      "fr",
      EMPTY_RULE_LOOKUP,
      [GUARD, MAGE],
      onZoom,
      onAdd,
      [],
      timers,
    );

  it("keeps a pinned popover open while the user clicks elsewhere", () => {
    const lookup = ruleLookupOf({
      states: [
        {
          id: "stunned",
          name: { fr: "Étourdi", en: "Stunned" },
          description: { fr: "Hors d’état d’agir.", en: "Cannot act." },
        },
      ],
    });
    renderView(
      "eldoria",
      ok("Le garde [[states:stunned]] et [[npcs:city-guard|le mage]]."),
      "en",
      lookup,
      [GUARD, MAGE],
    );
    fireEvent.click(screen.getByRole("button", { name: "Stunned" }));
    const toggle = screen.getByRole("button", { name: "References" });
    fireEvent.pointerDown(toggle);
    fireEvent.click(toggle);
    expect(screen.getByRole("dialog", { name: "Stunned" })).toBeVisible();
  });

  const column = () =>
    within(screen.getByRole("region", { name: "Références" }));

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
    const timers = createFakeTimers();
    view(
      MD,
      () => {},
      () => {},
      timers,
    );
    fireEvent.click(screen.getByRole("button", { name: "Références" }));
    fireEvent.click(screen.getByRole("button", { name: "le mage" }));
    const entry = screen.getByText("Mage").closest("li");
    expect(entry).not.toBeNull();
    expect(scrolled).toContain(entry);
    expect(entry?.className).toContain("bg-accent-100");
    timers.advance(HIGHLIGHT_MS - 1);
    expect(entry?.className).toContain("bg-accent-100");
    timers.advance(1);
    expect(entry?.className).not.toContain("bg-accent-100");
  });

  it("scrolls the body to the first mention from the entry's button", () => {
    view();
    fireEvent.click(
      screen.getByRole("button", { name: "Aller à la mention de Garde" }),
    );
    expect(scrolled.at(-1)).toBe(screen.getByRole("button", { name: "Garde" }));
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

  it("expands an entry in place, one at a time", () => {
    view();
    const mage = column().getByRole("button", { name: /^Mage/ });
    const guard = column().getByRole("button", { name: /^Garde/ });
    expect(mage).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(mage);
    expect(mage).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Encaissement 4")).toBeVisible();
    fireEvent.click(guard);
    expect(mage).toHaveAttribute("aria-expanded", "false");
    expect(guard).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByText("Encaissement 4")).toHaveLength(1);
    fireEvent.click(guard);
    expect(guard).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Encaissement 4")).toBeNull();
  });

  it("expands the entry of a body reference, and again after another entry", () => {
    view();
    fireEvent.click(screen.getByRole("button", { name: "le mage" }));
    const mage = column().getByRole("button", { name: /^Mage/ });
    expect(mage).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(mage);
    fireEvent.click(screen.getByRole("button", { name: "le mage" }));
    expect(mage).toHaveAttribute("aria-expanded", "true");
  });

  it("adds the typed quantity to the combat from the expanded entry", () => {
    const onAdd = vi.fn<(npc: NpcRecord, count: number) => void>();
    view(MD, () => {}, onAdd);
    fireEvent.click(column().getByRole("button", { name: /^Garde/ }));
    fireEvent.change(screen.getByLabelText("Quantité pour Garde"), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Au combat" }));
    expect(onAdd).toHaveBeenCalledWith(GUARD, 3);
    expect(screen.getByText("Ajouté au combat ×3")).toBeVisible();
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
  const mount = (
    world: string,
    state: ScenarioState,
    timers = createFakeTimers(),
  ) => (
    <LanguageContext value="fr">
      <ScenarioView
        world={world}
        state={state}
        ruleLookup={EMPTY_RULE_LOOKUP}
        npcs={[]}
        illustrations={[]}
        onPortraitClick={() => {}}
        onAddToCombat={() => {}}
        timers={timers}
        active
        onSaved={() => {}}
      />
    </LanguageContext>
  );
  const toc = () => screen.getByRole("navigation", { name: "Sommaire" });
  // The Scenario's own scroller, beside the contents.
  const panel = () => toc().nextElementSibling as HTMLElement;

  it("lists h2 and h3 headings, not the h1", () => {
    render(mount("eldoria", ok(MD)));
    expect(
      within(toc())
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["Modifier le scénario", "Act one", "Scene", "Act two"]);
  });

  it("is empty when there is no Scenario", () => {
    render(mount("eldoria", { kind: "absent" }));
    expect(within(toc()).queryAllByRole("button")).toHaveLength(0);
  });

  it("highlights the first section, then the one the reader reached", () => {
    tops = { a3: 100, a7: 400, a9: 900 };
    const timers = createFakeTimers();
    render(mount("eldoria", ok(MD), timers));
    const current = () =>
      within(toc()).getByRole("button", { current: "location" }).textContent;
    expect(current()).toBe("Act one");
    tops = { a3: -500, a7: 60, a9: 61 };
    fireEvent.scroll(panel());
    timers.flushFrames();
    expect(current()).toBe("Scene");
  });

  it("reads the reached section at most once per frame", async () => {
    tops = { a3: 100, a7: 400, a9: 900 };
    const timers = createFakeTimers();
    const frames = vi.spyOn(timers, "requestFrame");
    render(mount("eldoria", ok(MD), timers));
    expect(frames).not.toHaveBeenCalled();
    tops = { a3: -500, a7: -400, a9: 50 };
    for (let i = 0; i < 5; i++) fireEvent.scroll(panel());
    expect(frames).toHaveBeenCalledTimes(1);
    // Moved again before the frame: the frame reads the latest position.
    tops = { a3: -500, a7: -400, a9: 10 };
    fireEvent.scroll(panel());
    timers.flushFrames();
    expect(
      within(toc()).getByRole("button", { current: "location" }),
    ).toHaveTextContent("Act two");
    tops = { a3: -500, a7: 60, a9: 61 };
    fireEvent.scroll(panel());
    expect(frames).toHaveBeenCalledTimes(2);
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

  it("reads the section at the restored position without waiting for a frame", () => {
    const timers = createFakeTimers();
    tops = { a3: -500, a7: 60, a9: 61 };
    render(mount("eldoria", ok(MD), timers));
    expect(
      within(toc()).getByRole("button", { current: "location" }),
    ).toHaveTextContent("Scene");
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

const art = (
  id: string,
  title: string,
  world: string | null = "eldoria",
): Illustration => ({
  id,
  world,
  url: `/api/illustrations/${id}.png`,
  title: { fr: title, en: `${title} (en)` },
  category: "map",
});
const ART_MD = "Voir [[illustrations:map|le plan]], [[illustrations:ghost]].";

describe("ScenarioView Illustration references", () => {
  let scrolled: Element[];
  beforeEach(() => {
    localStorage.clear();
    scrolled = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
  });
  const view = (
    illustrations: readonly Illustration[] | null,
    md = ART_MD,
    language: "fr" | "en" = "fr",
    timers: Timers = createFakeTimers(),
  ) =>
    renderView(
      "eldoria",
      ok(md),
      language,
      EMPTY_RULE_LOOKUP,
      [MAGE],
      () => {},
      () => {},
      illustrations,
      timers,
    );
  const entries = () =>
    screen
      .getAllByRole("listitem")
      .filter((li) => li.hasAttribute("data-illustration-entry"));

  it("keeps the section hidden and the link plain until the catalog loads", () => {
    const { rerender } = view(null);
    expect(screen.queryByRole("region", { name: "Références" })).toBeNull();
    expect(screen.getByText(/le plan/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "le plan" })).toBeNull();
    rerender(
      <LanguageContext value="fr">
        <ScenarioView
          world="eldoria"
          state={ok(ART_MD)}
          ruleLookup={EMPTY_RULE_LOOKUP}
          npcs={[]}
          illustrations={[art("map", "Plan")]}
          onPortraitClick={() => {}}
          onAddToCombat={() => {}}
          timers={createFakeTimers()}
          active
          onSaved={() => {}}
        />
      </LanguageContext>,
    );
    expect(screen.getByRole("button", { name: "le plan" })).toBeVisible();
    expect(entries()).toHaveLength(1);
  });

  it("reads an unlabelled Reference as the Illustration's title", () => {
    const { container } = view(
      [art("map", "Plan")],
      "Voir [[illustrations:map]].",
      "en",
    );
    expect(
      container.querySelector('[data-illustration-mention="map"]'),
    ).toHaveTextContent("Plan (en)");
  });

  it("lists Illustrations after the PNJ, in order of first mention", () => {
    view(
      [art("b", "Bravo"), art("a", "Alpha")],
      "[[npcs:mage]] [[illustrations:a]] [[illustrations:b]] [[illustrations:a]]",
    );
    const headings = screen
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(headings).toEqual(["PNJ", "Illustrations"]);
    expect(entries().map((li) => li.textContent)).toEqual([
      expect.stringContaining("Alpha"),
      expect.stringContaining("Bravo"),
    ]);
  });

  it("treats an id present twice as unresolved", () => {
    view([art("map", "Plan"), art("map", "Autre", "frostholm")]);
    expect(screen.queryByRole("region", { name: "Références" })).toBeNull();
    expect(screen.queryByRole("button", { name: "le plan" })).toBeNull();
  });

  it("tags only an Illustration of another World, with its name", () => {
    view(
      [
        art("own", "Propre"),
        art("common", "Grotte", null),
        art("far", "Lointaine", "frostholm"),
      ],
      "[[illustrations:own]] [[illustrations:common]] [[illustrations:far]]",
    );
    const [own, common, far] = entries();
    expect(own).not.toHaveTextContent("eldoria");
    expect(common).not.toHaveTextContent("Commun");
    expect(far).toHaveTextContent("frostholm");
  });

  it("titles in the Language and zooms from the thumbnail or the title", () => {
    view([art("map", "Plan")], ART_MD, "en");
    fireEvent.click(screen.getByRole("button", { name: "Enlarge Plan (en)" }));
    expect(screen.getByRole("dialog", { name: "Enlarged view" })).toBeVisible();
    fireEvent.click(screen.getByRole("dialog", { name: "Enlarged view" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Plan (en)" }));
    expect(screen.getByRole("dialog", { name: "Enlarged view" })).toBeVisible();
  });

  it("shows the placeholder with the title when the file fails, in the entry and the zoom", () => {
    view([art("map", "Plan")]);
    const entry = entries()[0];
    if (!entry) throw new Error("no entry");
    fireEvent.error(entry.querySelector("img") as HTMLImageElement);
    expect(within(entry).getByTestId("illustration-broken")).toBeVisible();
    expect(entry).toHaveTextContent("Plan");
    fireEvent.click(
      within(entry).getByRole("button", { name: "Agrandir Plan" }),
    );
    const zoom = screen.getByRole("dialog", { name: "Vue agrandie" });
    fireEvent.error(zoom.querySelector("img") as HTMLImageElement);
    expect(within(zoom).getByTestId("illustration-broken")).toBeVisible();
    expect(zoom).toHaveTextContent("Plan");
  });

  it("highlights the entry from a body link and scrolls back from ↑ mention", () => {
    const timers = createFakeTimers();
    view([art("map", "Plan")], ART_MD, "fr", timers);
    fireEvent.click(screen.getByRole("button", { name: "le plan" }));
    const entry = entries()[0];
    expect(scrolled).toContain(entry);
    expect(entry?.className).toContain("bg-accent-100");
    timers.advance(HIGHLIGHT_MS - 1);
    expect(entry?.className).toContain("bg-accent-100");
    timers.advance(1);
    expect(entry?.className).not.toContain("bg-accent-100");
    fireEvent.click(
      screen.getByRole("button", { name: "Aller à la mention de Plan" }),
    );
    expect(scrolled.at(-1)).toBe(
      screen.getByRole("button", { name: "le plan" }),
    );
  });
});
