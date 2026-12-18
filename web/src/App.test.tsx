import {
  npcSchema,
  type ApiNpcsResponse,
  type NpcRecord,
  type TalentRecord,
} from "@dm-display/shared";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeTimers } from "./test/fakeTimers";
import { App } from "./App";

// Counts the renders of each talent description: one per talent card render.
const markdownRenders = vi.hoisted(() => new Map<string, number>());
vi.mock("./components/SafeMarkdown", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("./components/SafeMarkdown")>();
  return {
    ...actual,
    SafeMarkdown: (props: Parameters<typeof actual.SafeMarkdown>[0]) => {
      const n = markdownRenders.get(props.content) ?? 0;
      markdownRenders.set(props.content, n + 1);
      return actual.SafeMarkdown(props);
    },
  };
});

const json = (body: unknown, status = 200) => Response.json(body, { status });
const apiError = (code: string, status = 503) =>
  json({ error: { code, params: {} } }, status);
const MISSING = "Le dossier DATA_DIR n'existe pas";

const npc = (
  id: string,
  world: string,
  type: NpcRecord["type"] = "minion",
): NpcRecord => ({
  ...npcSchema.parse({
    name: id,
    type,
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
  id: `${world}/${id}`,
  world,
  filename: `${id}.json`,
});

/** An `/api/npcs` body; the Worlds come from `/api/worlds` (`worldsJson`). */
const sample = (overrides: Partial<ApiNpcsResponse> = {}): ApiNpcsResponse => ({
  npcs: [npc("a", "faerun"), npc("b", "faerun"), npc("c", "eberron")],
  warnings: [],
  ...overrides,
});

/** Rivals: a Minion added with a quantity makes one group, not N cards. */
const rivals = () =>
  sample({
    npcs: [
      npc("a", "faerun", "rival"),
      npc("b", "faerun", "rival"),
      npc("c", "eberron", "rival"),
    ],
  });

const worldSelect = () => screen.getByRole("combobox", { name: "Monde" });
const openNpcs = async () => {
  fireEvent.click(screen.getByRole("tab", { name: "PNJ" }));
  return screen.findByRole("tabpanel", { name: "PNJ" });
};
const searchBox = () =>
  screen.getByRole("searchbox", { name: "Rechercher des PNJ" });
const pickWorld = (value: string) =>
  fireEvent.change(worldSelect(), { target: { value } });
/** Opens the Avertissements drawer once `count` warnings have loaded. */
const openWarnings = async (count = 1) => {
  const name = `Avertissements ${count}`;
  fireEvent.click(await screen.findByRole("button", { name }));
  return screen.getByRole("dialog", { name: "Avertissements" });
};

describe("App", () => {
  const fetchMock = vi.fn<typeof fetch>();
  const q = {
    npcs: [] as Response[],
    worlds: [] as Response[],
    rules: [] as Response[],
    talents: [] as Response[],
    music: [] as Response[],
    translations: [] as Response[],
    skills: [] as Response[],
    illustrations: [] as Response[],
    scenario: [] as Response[],
  };
  const talentsJson = (talents: unknown[] = [], warnings: unknown[] = []) =>
    json({ talents, warnings });
  /** Queues the next `/api/talents` reply. */
  const serveTalents = (...talents: unknown[]) =>
    q.talents.push(talentsJson(talents));
  const rulesJson = (states: unknown[] = [], warnings: unknown[] = []) =>
    json({ states, qualities: [], criticalInjuries: [], warnings });
  const musicJson = (warnings: unknown[] = []) =>
    json({ tracks: [], warnings });
  const skillsJson = (warnings: unknown[] = []) =>
    json({ skills: [], warnings });
  const illustrationsJson = (
    illustrations: unknown[] = [],
    warnings: unknown[] = [],
  ) => json({ illustrations, warnings });
  const translationsJson = () =>
    json({
      complete: false,
      coverage: [{ resource: "talents", translated: 0, total: 1 }],
      missing: [
        {
          resource: "talents",
          file: "common/talents/core.json",
          name: "Cran",
          fields: [{ path: "grit.name", fr: "Cran" }],
        },
      ],
    });
  const worldsJson = (
    names = ["faerun", "eberron"],
    warnings: unknown[] = [],
  ) =>
    json({
      worlds: names.map((name) => ({ name, hasScenario: false })),
      warnings,
    });
  beforeEach(() => {
    localStorage.clear();
    q.npcs = [];
    q.worlds = [];
    q.rules = [];
    q.talents = [];
    q.music = [];
    q.translations = [];
    q.skills = [];
    q.illustrations = [];
    q.scenario = [];
    // Each endpoint pops its own queue; all but /api/npcs have defaults.
    const routes: Record<string, () => Response | undefined> = {
      "/api/npcs": () => q.npcs.shift(),
      "/api/worlds": () => q.worlds.shift() ?? worldsJson(),
      "/api/rules": () => q.rules.shift() ?? rulesJson(),
      "/api/talents": () => q.talents.shift() ?? talentsJson(),
      "/api/music": () => q.music.shift() ?? musicJson(),
      "/api/translations": () => q.translations.shift() ?? translationsJson(),
      "/api/skills": () => q.skills.shift() ?? skillsJson(),
      "/api/illustrations": () =>
        q.illustrations.shift() ?? illustrationsJson(),
      "/api/worlds/faerun/scenario": () => q.scenario.shift(),
    };
    const reply = (u: RequestInfo | URL) => {
      const url = typeof u === "string" ? u : "";
      const res = routes[url]?.();
      return res
        ? Promise.resolve(res)
        : Promise.reject(new Error(`No fake response for ${url}`));
    };
    vi.stubGlobal("fetch", fetchMock.mockReset().mockImplementation(reply));
  });
  afterEach(() => vi.unstubAllGlobals());

  const mountWith = (...responses: Response[]) => {
    q.npcs.push(...responses);
    return render(<App />);
  };

  it("renders the GM screen header with five French Page tabs and shortcut hints", async () => {
    mountWith(json(sample()));
    expect(screen.getByRole("heading", { name: "Écran du MJ" })).toBeVisible();
    const tabs = screen.getAllByRole("tab");
    for (const [i, name] of [
      "Scénario",
      "Combat",
      "PNJ",
      "Talents",
      "Illustrations",
    ].entries())
      expect(tabs[i]).toHaveAccessibleName(name);
    expect(tabs.map((t) => t.getAttribute("title"))).toEqual(
      [1, 2, 3, 4, 5].map((n) => `Raccourci : ${n}`),
    );
    const panel = await screen.findByRole("tabpanel", { name: "Scénario" });
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(within(panel).getByText(/Choisissez un monde/)).toBeVisible();
    expect(worldSelect()).toHaveValue("");
  });

  it("shows each Page when its tab is clicked, with the Illustrations grid scoped to the World", async () => {
    const ill = (id: string, world: string | null) => ({
      id,
      world,
      url: `/api/x/${id}.png`,
      title: id,
      category: "map",
    });
    q.illustrations.push(
      illustrationsJson([ill("realm", null), ill("faerun-map", "faerun")]),
    );
    mountWith(json(sample()));
    await screen.findByRole("tabpanel", { name: "Scénario" });
    const panel = await openNpcs();
    expect(within(panel).getByText("Tous les mondes")).toBeVisible();
    expect(within(panel).getByText("3 PNJ")).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Illustrations" }));
    const images = screen.getByRole("tabpanel", { name: "Illustrations" });
    expect(await within(images).findByText("2 illustrations")).toBeVisible();
    expect(
      within(images).getAllByRole("heading", { name: "Illustrations" }),
    ).toHaveLength(1);
    pickWorld("eberron");
    expect(within(images).getByText("1 illustration")).toBeVisible();
    expect(within(images).queryByText("faerun-map")).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Illustrations" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("keeps every Page mounted, hiding inactive ones as inert", async () => {
    mountWith(json(sample()));
    await screen.findByRole("tabpanel", { name: "Scénario" });
    const panels = screen.getAllByRole("tabpanel", { hidden: true });
    expect(panels.map((p) => p.getAttribute("aria-label"))).toEqual([
      "Scénario",
      "Combat",
      "PNJ",
      "Talents",
      "Illustrations",
    ]);
    const hidden = panels.filter((p) => p.hasAttribute("inert"));
    expect(hidden).toHaveLength(4);
    for (const p of hidden) expect(p).not.toBeVisible();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  });

  it("keeps a Page's own state across Page switches", async () => {
    serveTalents(grit);
    mountWith(json(sample()));
    fireEvent.click(screen.getByRole("tab", { name: "Talents" }));
    const panel = await screen.findByRole("tabpanel", { name: "Talents" });
    const search = within(panel).getByRole("searchbox");
    fireEvent.change(search, { target: { value: "blow" } });
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    fireEvent.click(screen.getByRole("tab", { name: "Talents" }));
    expect(within(panel).getByRole("searchbox")).toHaveValue("blow");
  });

  it("adds a wound without re-rendering any talent card or rebuilding the Scenario text", async () => {
    serveTalents(grit);
    q.worlds.push(worldsJson(["faerun", "eberron"]));
    q.scenario.push(
      json({
        scenario: { markdown: "The vault is [[talents:grit]] guarded." },
        warnings: [],
      }),
    );
    mountWith(json(rivals()));
    await within(worldSelect()).findByRole("option", { name: "faerun" });
    pickWorld("faerun");
    const scenarioPanel = screen.getByRole("tabpanel", { name: "Scénario" });
    const paragraph = (
      await within(scenarioPanel).findByText(/The vault is/)
    ).closest("p")!;
    const nodes = [...paragraph.childNodes];
    expect(nodes.length).toBeGreaterThan(1);
    fireEvent.click(screen.getByRole("tab", { name: "Talents" }));
    const talents = await screen.findByRole("tabpanel", { name: "Talents" });
    await within(talents).findByRole("article");
    fireEvent.click(screen.getByRole("tab", { name: "PNJ" }));
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    const combat = screen.getByRole("tabpanel", { name: "Combat" });
    fireEvent.click(within(combat).getByRole("button", { name: "Ajouter" }));
    const card = within(combat).getAllByRole("article")[0]!;
    markdownRenders.clear();
    fireEvent.click(
      within(card).getByRole("button", { name: "Augmenter les blessures" }),
    );
    expect(
      within(card).getByRole("button", { name: "Blessures" }),
    ).toHaveTextContent("1");
    expect([...markdownRenders]).toEqual([]);
    expect(scenarioPanel.contains(paragraph)).toBe(true);
    expect([...paragraph.childNodes]).toEqual(nodes);
  });

  it("shows a loading banner during the initial fetch while Pages stay mounted", () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    render(<App />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Chargement des données…",
    );
    expect(screen.getByRole("tabpanel", { name: "Scénario" })).toBeVisible();
  });

  it("shows a non-blocking loading banner while loaded data refreshes", async () => {
    mountWith(json(sample()));
    const panel = await openNpcs();
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    fireEvent.click(screen.getByRole("button", { name: "Actualiser" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Chargement des données…",
    );
    expect(within(panel).getByText("3 PNJ")).toBeVisible();
  });

  it("shows a failed refresh in the banner while the current Page keeps its view", async () => {
    q.worlds.push(worldsJson(), apiError("dataDirMissing"));
    mountWith(json(sample()), apiError("dataDirMissing"));
    const panel = await openNpcs();
    fireEvent.change(searchBox(), { target: { value: "a" } });
    fireEvent.click(screen.getByRole("button", { name: "Actualiser" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(MISSING);
    expect(screen.getByRole("tabpanel", { name: "PNJ" })).toBe(panel);
    expect(searchBox()).toHaveValue("a");
    expect(within(panel).getByText("1 sur 3 PNJ")).toBeVisible();
  });

  it("restores the last Page and World after a reload", async () => {
    const first = mountWith(json(sample()));
    await openNpcs();
    pickWorld("eberron");
    first.unmount();
    mountWith(json(sample()));
    const panel = await screen.findByRole("tabpanel", { name: "PNJ" });
    expect(await within(panel).findByText("1 PNJ")).toBeVisible();
    expect(worldSelect()).toHaveValue("eberron");
  });

  it("shows Scénario for an invalid remembered Page", async () => {
    localStorage.setItem("dm-display:page:v1", "rules");
    mountWith(json(sample()));
    expect(
      await screen.findByRole("tabpanel", { name: "Scénario" }),
    ).toBeVisible();
  });

  it("shows all Worlds for a missing remembered World until one is loaded", async () => {
    localStorage.setItem("dm-display:world:v1", "eberron");
    q.worlds.push(worldsJson([]));
    const first = mountWith(json(sample()));
    const panel = await openNpcs();
    expect(await within(panel).findByText("3 PNJ")).toBeVisible();
    expect(worldSelect()).toHaveValue("");
    first.unmount();
    mountWith(json(sample()));
    expect(await screen.findByText("1 PNJ")).toBeVisible();
    expect(worldSelect()).toHaveValue("eberron");
  });

  describe("NPC selection", () => {
    const sheet = () =>
      screen.getByRole("complementary", { name: "Fiche du PNJ" });
    const card = (name: string) =>
      screen.getByRole("button", { name }).closest("article");

    it("starts empty, selects on click, and survives a Page switch", async () => {
      mountWith(json(sample()));
      const panel = await openNpcs();
      expect(sheet()).toHaveTextContent(
        "Sélectionnez un PNJ pour afficher sa fiche.",
      );
      fireEvent.click(within(panel).getByRole("button", { name: "b" }));
      expect(
        within(sheet()).getByRole("heading", { level: 3 }),
      ).toHaveTextContent("b");
      fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
      fireEvent.click(screen.getByRole("tab", { name: "PNJ" }));
      expect(
        within(sheet()).getByRole("heading", { level: 3 }),
      ).toHaveTextContent("b");
    });

    it("is not kept across a reload", async () => {
      const first = mountWith(json(sample()));
      await openNpcs();
      fireEvent.click(screen.getByRole("button", { name: "a" }));
      first.unmount();
      mountWith(json(sample()));
      await openNpcs();
      expect(sheet()).toHaveTextContent("Sélectionnez un PNJ");
    });

    it("clears on a World change only when the NPC is not in the new World", async () => {
      mountWith(json(sample()));
      await openNpcs();
      fireEvent.click(screen.getByRole("button", { name: "a" }));
      pickWorld("faerun");
      expect(sheet()).toHaveTextContent("a");
      expect(card("a")).toHaveClass("border-accent");
      pickWorld("eberron");
      expect(sheet()).toHaveTextContent("Sélectionnez un PNJ");
      pickWorld("faerun");
      expect(sheet()).toHaveTextContent("Sélectionnez un PNJ");
    });

    it("is never cleared by search, even when the grid hides the card", async () => {
      mountWith(json(sample()));
      await openNpcs();
      fireEvent.click(screen.getByRole("button", { name: "a" }));
      fireEvent.change(searchBox(), { target: { value: "c" } });
      expect(
        screen.queryByRole("button", { name: "a" }),
      ).not.toBeInTheDocument();
      expect(
        within(sheet()).getByRole("heading", { level: 3 }),
      ).toHaveTextContent("a");
    });
  });

  it("scopes the NPC count when selecting a world", async () => {
    mountWith(json(sample()));
    const panel = await openNpcs();
    pickWorld("eberron");
    expect(within(panel).getByText("eberron")).toBeVisible();
    expect(within(panel).getByText("1 PNJ")).toBeVisible();
  });

  it("switches tabs while preserving the selected world filter", async () => {
    mountWith(json(sample()));
    await openNpcs();
    pickWorld("faerun");
    // Combat is edge to edge (canvas): no title or scope line to check.
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    for (const tab of ["Scénario", "PNJ"]) {
      fireEvent.click(screen.getByRole("tab", { name: tab }));
      const panel = screen.getByRole("tabpanel", { name: tab });
      expect(within(panel).getByRole("heading", { name: tab })).toBeVisible();
      expect(within(panel).getByText("faerun")).toBeVisible();
    }
    expect(worldSelect()).toHaveValue("faerun");
  });

  it("lists warnings in a drawer, not a banner, and keeps the Page", async () => {
    const warnings = [
      { path: "faerun/npcs/bad.json", code: "notAFile", params: {} },
    ];
    mountWith(json(sample({ warnings })));
    expect(await openNpcs()).toBeVisible();
    expect(screen.queryByRole("region", { name: /Avertissements/ })).toBeNull();
    const drawer = await openWarnings();
    const file = within(drawer).getByRole("region", {
      name: "faerun/npcs/bad.json",
    });
    expect(file).toHaveTextContent("Ce n'est pas un fichier");
    expect(screen.getByRole("tabpanel", { name: "PNJ" })).toBeVisible();
  });

  it("lists the missing Translations of /api/translations, keeps them across Language, and closes like every drawer", async () => {
    mountWith(json(sample()));
    const open = async () => {
      fireEvent.click(
        await screen.findByRole("button", { name: "Traductions" }),
      );
      return screen.getByRole("dialog", { name: "Traductions" });
    };
    const drawer = await open();
    await within(drawer).findByRole("region", { name: "Cran" });
    expect(drawer).toHaveTextContent("common/talents/core.json");
    expect(drawer).toHaveTextContent("grit.name");
    press("l");
    const english = screen.getByRole("dialog", { name: "Translations" });
    expect(english).toHaveTextContent("Coverage per resource");
    fireEvent.click(screen.getByRole("button", { name: "Translations" }));
    expect(screen.queryByRole("dialog", { name: "Translations" })).toBeNull();
    press("l");
    press("Escape");
    expect(screen.queryByRole("dialog", { name: "Traductions" })).toBeNull();
    fireEvent.click(await open());
    expect(screen.queryByRole("dialog", { name: "Traductions" })).toBeNull();
    await open();
    press("r");
    expect(screen.queryByRole("dialog", { name: "Traductions" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Règles" })).toBeVisible();
  });

  it("opens the Rules drawer below the header, over the Pages only", async () => {
    mountWith(json(sample()));
    await openNpcs();
    press("r");
    const area = screen.getByRole("dialog", { name: "Règles" }).parentElement;
    expect(area).toContainElement(document.querySelector("main"));
    expect(area).not.toContainElement(document.querySelector("header"));
  });

  it("toggles the Noms drawer with N and its header button, one drawer at a time", async () => {
    mountWith(json(sample()));
    await openNpcs();
    const names = () =>
      screen.queryByRole("dialog", { name: "Générateur de noms" });
    press("n");
    expect(names()).toBeVisible();
    press("r");
    expect(names()).toBeNull();
    expect(screen.getByRole("dialog", { name: "Règles" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Noms" }));
    expect(names()).toBeVisible();
    expect(screen.queryByRole("dialog", { name: "Règles" })).toBeNull();
    press("Escape");
    expect(names()).toBeNull();
    press("n");
    press("n");
    expect(names()).toBeNull();
  });

  it("hides the Avertissements button when no resource has warnings", async () => {
    mountWith(json(sample()));
    await openNpcs();
    expect(screen.queryByRole("button", { name: /Avertissements/ })).toBeNull();
  });

  it("keeps the drawer open across Language, World and Page changes", async () => {
    const warnings = [{ path: "music.json", code: "notAFile", params: {} }];
    mountWith(json(sample({ warnings })));
    await openWarnings();
    press("l");
    const drawer = screen.getByRole("dialog", { name: "Warnings" });
    expect(drawer).toHaveTextContent("Not a file");
    const world = screen.getByRole("combobox", { name: "World" });
    fireEvent.change(world, { target: { value: "faerun" } });
    press("2");
    expect(drawer).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Warnings 1" }));
    expect(screen.queryByRole("dialog", { name: "Warnings" })).toBeNull();
  });

  it("closes the drawer with Escape, its backdrop, or by opening Règles", async () => {
    const warnings = [{ path: "music.json", code: "notAFile", params: {} }];
    mountWith(json(sample({ warnings })));
    const drawer = () =>
      screen.queryByRole("dialog", { name: "Avertissements" });
    await openWarnings();
    press("Escape");
    expect(drawer()).toBeNull();
    fireEvent.click(await openWarnings());
    expect(drawer()).toBeNull();
    await openWarnings();
    press("r");
    expect(drawer()).toBeNull();
    expect(screen.getByRole("dialog", { name: "Règles" })).toBeVisible();
    await openWarnings();
    expect(screen.queryByRole("dialog", { name: "Règles" })).toBeNull();
  });

  it("closes the drawer when a refresh leaves no warnings", async () => {
    const warnings = [{ path: "music.json", code: "notAFile", params: {} }];
    mountWith(json(sample({ warnings })), json(sample()));
    await openWarnings();
    fireEvent.click(screen.getByRole("button", { name: "Actualiser" }));
    await vi.waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("shows one DATA_DIR banner on 503 and recovers when Refresh is clicked", async () => {
    q.worlds.push(apiError("dataDirMissing"));
    mountWith(apiError("dataDirMissing"), json(sample()));
    const alert = await screen.findByRole("alert");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(alert).toHaveTextContent(MISSING);
    expect(alert).toHaveTextContent(/DATA_DIR.*Actualiser/i);
    fireEvent.click(screen.getByRole("button", { name: "Actualiser" }));
    expect(await openNpcs()).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("lists the Worlds of /api/worlds in the World selection", async () => {
    q.worlds.push(worldsJson(["eberron", "khorvaire"]));
    mountWith(json(sample()));
    const select = worldSelect();
    await within(select).findByRole("option", { name: "khorvaire" });
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Tous les mondes", "eberron", "khorvaire"]);
  });

  it("drives the DATA_DIR banner from /api/worlds", async () => {
    q.worlds.push(apiError("dataDirUnreadable"));
    mountWith(json(sample()));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Le dossier DATA_DIR est illisible",
    );
  });

  it("shows /api/worlds warnings in the warnings drawer", async () => {
    const ww = { path: "worlds", code: "notADirectory", params: {} };
    q.worlds.push(worldsJson([], [ww]));
    mountWith(json(sample()));
    const b = await openWarnings();
    expect(b).toHaveTextContent("worldsCe n'est pas un dossier");
  });

  const refreshWith = async (...responses: Response[]) => {
    q.npcs.push(...responses);
    const refresh = screen.getByRole("button", { name: "Actualiser" });
    await vi.waitFor(() => expect(refresh).toBeEnabled());
    fireEvent.click(refresh);
  };

  it("acknowledges a successful refresh with a Toast that disappears on its own", async () => {
    const clock = createFakeTimers();
    q.npcs.push(json(sample()));
    render(<App timers={clock} />);
    await refreshWith(json(sample()));
    expect(await screen.findByText("Données rechargées")).toBeVisible();
    clock.advance(2900);
    expect(screen.getByText("Données rechargées")).toBeVisible();
    clock.advance(400);
    expect(screen.queryByText("Données rechargées")).not.toBeInTheDocument();
  });

  it("refreshes every resource on Actualiser with one Toast", async () => {
    q.npcs.push(json(sample()));
    render(<App timers={createFakeTimers()} />);
    await refreshWith(json(sample()));
    const urls = () => fetchMock.mock.calls.map(([u]) => u);
    const all =
      "worlds rules talents npcs music translations skills illustrations".split(
        " ",
      );
    for (const r of all)
      expect(urls().filter((u) => u === `/api/${r}`)).toHaveLength(2);
    expect(await screen.findAllByText("Données rechargées")).toHaveLength(1);
  });

  it("fetches the Scenario of the picked World, and again on Actualiser", async () => {
    q.npcs.push(json(sample()));
    q.scenario.push(
      json({ scenario: { markdown: "# Old" }, warnings: [] }),
      json({ scenario: { markdown: "# New" }, warnings: [] }),
    );
    render(<App timers={createFakeTimers()} />);
    const panel = await screen.findByRole("tabpanel", { name: "Scénario" });
    await vi.waitFor(() => expect(worldSelect()).toBeEnabled());
    pickWorld("faerun");
    expect(
      await within(panel).findByRole("heading", { name: "Old" }),
    ).toBeVisible();
    await refreshWith(json(sample()));
    expect(
      await within(panel).findByRole("heading", { name: "New" }),
    ).toBeVisible();
  });

  it("shows a Scenario failure inside the Page, not in the shell", async () => {
    q.npcs.push(json(sample()));
    q.scenario.push(apiError("internalError", 500));
    render(<App timers={createFakeTimers()} />);
    const panel = await screen.findByRole("tabpanel", { name: "Scénario" });
    await vi.waitFor(() => expect(worldSelect()).toBeEnabled());
    pickWorld("faerun");
    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      "Scénario indisponible",
    );
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("fails the whole refresh when only one resource fails", async () => {
    q.npcs.push(json(sample()));
    q.music.push(musicJson(), apiError("internalError", 500));
    render(<App timers={createFakeTimers()} />);
    await refreshWith(json(sample()));
    expect(await screen.findByText("Échec du rechargement")).toBeVisible();
    expect(screen.queryByText("Données rechargées")).not.toBeInTheDocument();
  });

  it("combines every resource's warnings in one drawer", async () => {
    const w = (path: string) => ({ path, code: "notAFile", params: {} });
    q.worlds.push(worldsJson(undefined, [w("worlds/x")]));
    q.rules.push(rulesJson([], [w("common/rules/x")]));
    q.talents.push(talentsJson([], [w("common/talents/x")]));
    q.music.push(musicJson([w("common/music.json")]));
    q.skills.push(skillsJson([w("common/skills.json")]));
    q.illustrations.push(
      illustrationsJson([], [w("common/illustrations.json")]),
    );
    mountWith(json(sample({ warnings: [w("worlds/a/npcs/x")] })));
    const b = await openWarnings(7);
    expect(b).toHaveTextContent("7 avertissements dans 7 fichiers");
    expect(b).toHaveTextContent("common/illustrations.json");
    expect(b).toHaveTextContent("common/skills.json");
    for (const p of ["worlds/x", "common/rules/x", "common/talents/x"])
      expect(b).toHaveTextContent(p);
    expect(b).toHaveTextContent("common/music.json");
    expect(b).toHaveTextContent("worlds/a/npcs/x");
  });

  it("signals a failed refresh with a Toast while the banner keeps the details", async () => {
    q.npcs.push(json(sample()));
    q.worlds.push(worldsJson(), apiError("dataDirMissing"));
    render(<App timers={createFakeTimers()} />);
    await refreshWith(apiError("dataDirMissing"));
    expect(await screen.findByText("Échec du rechargement")).toBeVisible();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(MISSING);
    expect(alert).not.toHaveTextContent("Échec du rechargement");
  });

  it("replaces the current Toast with a new one, restarting its timer", async () => {
    const clock = createFakeTimers();
    q.npcs.push(json(sample()));
    render(<App timers={clock} />);
    await refreshWith(json(sample()));
    await screen.findByText("Données rechargées");
    clock.advance(2000);
    await refreshWith(apiError("internalError", 500));
    expect(await screen.findByText("Échec du rechargement")).toBeVisible();
    expect(screen.queryByText("Données rechargées")).not.toBeInTheDocument();
    clock.advance(1500);
    expect(screen.getByText("Échec du rechargement")).toBeVisible();
    clock.advance(2000);
    expect(screen.queryByText("Échec du rechargement")).not.toBeInTheDocument();
  });

  it("resets world filter to All worlds when selected world vanishes on refresh", async () => {
    const next = sample({ npcs: [npc("a", "faerun")] });
    q.worlds.push(worldsJson(), worldsJson(["faerun"]));
    mountWith(json(sample()), json(next));
    const panel = await openNpcs();
    pickWorld("eberron");
    expect(worldSelect()).toHaveValue("eberron");
    fireEvent.click(screen.getByRole("button", { name: "Actualiser" }));
    expect(await within(panel).findByText("Tous les mondes")).toBeVisible();
    expect(worldSelect()).toHaveValue("");
    expect(within(panel).getByText("1 PNJ")).toBeVisible();
  });

  it("shows the no-Worlds banner while each Page shows its own empty state", async () => {
    q.worlds.push(worldsJson([]));
    mountWith(json({ npcs: [], warnings: [] }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      /aucun monde trouvé.*DATA_DIR/i,
    );
    const panel = await openNpcs();
    expect(within(panel).getByText(/Aucun PNJ dans ce monde/)).toBeVisible();
  });

  it("renders NPC cards filtered by world and toggles world badges", async () => {
    mountWith(json(sample()));
    const panel = await openNpcs();
    expect(within(panel).getAllByRole("article")).toHaveLength(3);
    expect(within(panel).getAllByText("faerun")).toHaveLength(2);
    expect(within(panel).getByText("eberron")).toBeVisible();

    pickWorld("eberron");
    const card = within(panel).getByRole("article");
    expect(within(card).getByRole("button", { name: "c" })).toBeVisible();
    expect(within(card).queryByText("eberron")).not.toBeInTheDocument();
  });

  it("combines live search with World filter and restores world NPCs when cleared", async () => {
    mountWith(json(sample()));
    const panel = await openNpcs();
    pickWorld("faerun");
    fireEvent.change(searchBox(), { target: { value: "a" } });
    expect(within(panel).getByText("1 sur 2 PNJ")).toBeVisible();
    expect(within(panel).getAllByRole("article")).toHaveLength(1);
    fireEvent.click(within(panel).getByRole("button", { name: "Effacer" }));
    expect(within(panel).getByText("2 PNJ")).toBeVisible();
    expect(within(panel).getAllByRole("article")).toHaveLength(2);
  });

  it("persists search query across World filter changes and tab switches", async () => {
    mountWith(json(sample()));
    const panel = await openNpcs();
    fireEvent.change(searchBox(), { target: { value: "a" } });
    pickWorld("eberron");
    expect(searchBox()).toHaveValue("a");
    expect(
      within(panel).getByText("Aucun PNJ ne correspond aux filtres."),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    fireEvent.click(screen.getByRole("tab", { name: "PNJ" }));
    expect(searchBox()).toHaveValue("a");
  });

  it("opens a player-safe portrait modal on click and closes via Escape and backdrop", async () => {
    const spy = { ...npc("Spy", "faerun"), portrait: "s.png", notes: "Secret" };
    mountWith(json(sample({ npcs: [spy] })));
    await openNpcs();
    const btn = screen.getByRole("button", {
      name: "Agrandir le portrait de Spy",
    });
    btn.focus();
    fireEvent.click(btn);
    const dlg = screen.getByRole("dialog", { name: "Aperçu du portrait" });
    const img = within(dlg).getByRole("img", { name: "Portrait du PNJ" });
    expect(img).toHaveAttribute("src", "/api/worlds/faerun/images/s.png");
    expect(dlg).toHaveTextContent("");
    expect(within(dlg).queryByText(/Spy|Secret|Encaissement/)).toBeNull();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(btn).toHaveFocus();
    fireEvent.click(btn);
    fireEvent.click(screen.getByRole("dialog", { name: "Aperçu du portrait" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(btn).toHaveFocus();
  });

  it("shows empty combat state and adds multiple independent combatants", async () => {
    mountWith(json(rivals()));
    await openNpcs();
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    const panel = screen.getByRole("tabpanel", { name: "Combat" });
    expect(within(panel).getByText(/Aucun combattant\./)).toBeVisible();
    fireEvent.change(
      within(panel).getByRole("combobox", { name: "PNJ à ajouter" }),
      {
        target: { value: "faerun/b" },
      },
    );
    fireEvent.change(
      within(panel).getByRole("spinbutton", { name: "Quantité" }),
      {
        target: { value: "3" },
      },
    );
    fireEvent.click(within(panel).getByRole("button", { name: "Ajouter" }));
    expect(within(panel).getByText("3 en jeu")).toBeVisible();
    const list = within(panel).getByRole("list", { name: "Combattants" });
    expect(
      within(list)
        .getAllByRole("heading")
        .map((h) => h.textContent),
    ).toEqual(["b (1)", "b (2)", "b (3)"]);
  });

  it("scopes combat picker by world without wiping active combatants", async () => {
    mountWith(json(sample()));
    await openNpcs();
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    const panel = screen.getByRole("tabpanel", { name: "Combat" });
    const opts = () =>
      within(
        within(panel).getByRole("form", { name: "Ajouter des adversaires" }),
      )
        .getAllByRole("option")
        .map((o) => o.textContent);
    expect(opts()).toEqual(["a (faerun)", "b (faerun)", "c (eberron)"]);
    fireEvent.click(within(panel).getByRole("button", { name: "Ajouter" }));
    pickWorld("eberron");
    expect(opts()).toEqual(["c"]);
    expect(within(panel).getByText("a (1)")).toBeVisible();
  });

  it("updates wounds and color, removes a combatant, and clears the fight", async () => {
    mountWith(json(rivals()));
    await openNpcs();
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    const panel = screen.getByRole("tabpanel", { name: "Combat" });
    const click = (el: HTMLElement, name: string) =>
      fireEvent.click(within(el).getByRole("button", { name }));
    const qty = within(panel).getByRole("spinbutton", { name: "Quantité" });
    fireEvent.change(qty, { target: { value: "2" } });
    click(panel, "Ajouter");
    const first = within(panel).getAllByRole("article")[0]!;
    click(first, "Augmenter les blessures");
    click(first, "Jeton 1 : choisir la couleur");
    click(first, "Bleu");
    expect(
      within(first).getByRole("button", { name: "Blessures" }),
    ).toHaveTextContent("1");
    expect(first).toHaveAttribute("data-color", "blue");
    click(panel, "Retirer a (2)");
    expect(within(panel).getByText("1 en jeu")).toBeVisible();
    click(panel, "Vider le combat");
    click(panel, "Confirmer");
    expect(within(panel).getByText(/Aucun combattant/)).toBeVisible();
  });

  it("opens combatant stats across worlds and zooms portrait", async () => {
    const spy = { ...npc("Spy", "faerun"), portrait: "s.png", notes: "Secret" };
    mountWith(json(sample({ npcs: [spy, npc("c", "eberron")] })));
    await openNpcs();
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    pickWorld("eberron");
    fireEvent.click(screen.getByRole("button", { name: "Spy (1)" }));
    const stats = screen.getByRole("complementary");
    expect(within(stats).getByText("Secret")).toBeVisible();
    fireEvent.click(within(stats).getByRole("button", { name: /Agrandir/ }));
    const dlg = screen.getByRole("dialog", { name: "Aperçu du portrait" });
    expect(within(dlg).getByRole("img")).toHaveAttribute(
      "src",
      "/api/worlds/faerun/images/s.png",
    );
    expect(dlg).toHaveTextContent("");
  });

  it("adds 1 and N combatants from NPC cards, updates Combat tab badge, and lists them", async () => {
    mountWith(json(rivals()));
    const npcsPanel = await openNpcs();
    const [cardA, cardB] = within(npcsPanel).getAllByRole("article");
    fireEvent.click(within(cardA!).getByRole("button", { name: "Au combat" }));
    expect(within(cardA!).getByRole("status")).toHaveTextContent(
      "Ajouté au combat ×1",
    );
    expect(screen.getByRole("tab", { name: "PNJ" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: /Combat/ })).toHaveAccessibleName(
      "Combat 1",
    );
    fireEvent.change(
      within(cardB!).getByRole("spinbutton", { name: "Quantité pour b" }),
      { target: { value: "2" } },
    );
    fireEvent.click(within(cardB!).getByRole("button", { name: "Au combat" }));
    expect(within(cardB!).getByRole("status")).toHaveTextContent(
      "Ajouté au combat ×2",
    );
    const combatTab = screen.getByRole("tab", { name: /Combat/ });
    expect(combatTab).toHaveAccessibleName("Combat 3");
    fireEvent.click(combatTab);
    const list = screen.getByRole("list", { name: "Combattants" });
    expect(
      within(list)
        .getAllByRole("heading")
        .map((h) => h.textContent),
    ).toEqual(["a (1)", "b (2)", "b (3)"]);
  });

  const ruleSample = () => {
    const entries = [{ id: "staggered", name: "Chancelant", description: "X" }];
    const talents = [{ id: "blow", note: "[[states:staggered]]" }];
    q.rules.push(rulesJson(entries));
    return sample({ npcs: [{ ...npc("Knight", "faerun"), talents }] });
  };
  const openRule = (el = document.body) => {
    const t = within(el).getByRole("button", { name: "Chancelant" });
    fireEvent.mouseEnter(t);
    return screen.getByRole("dialog", { name: "Chancelant" });
  };

  it("goes from a popover to its entry in the Rules drawer, closing the popovers", async () => {
    mountWith(json(ruleSample()));
    await openNpcs();
    fireEvent.click(screen.getByRole("button", { name: "Knight" }));
    openRule();
    fireEvent.click(
      screen.getByRole("button", { name: "Ouvrir dans les règles" }),
    );
    const drawer = screen.getByRole("dialog", { name: "Règles" });
    expect(screen.queryByRole("dialog", { name: "Chancelant" })).toBeNull();
    expect(
      within(drawer).getByRole("searchbox", { name: "Rechercher des règles" }),
    ).toHaveValue("Chancelant");
    expect(
      within(drawer)
        .getByRole("heading", { name: "Chancelant" })
        .closest("article"),
    ).toHaveAttribute("data-highlighted", "true");
  });

  it("renders interactive rule popups in expanded NPC cards", async () => {
    mountWith(json(ruleSample()));
    await openNpcs();
    fireEvent.click(screen.getByRole("button", { name: "Knight" }));
    expect(openRule()).toHaveTextContent("X");
  });

  it("matches resolved rule names in NPC live search", async () => {
    mountWith(json(ruleSample()));
    await openNpcs();
    fireEvent.change(searchBox(), { target: { value: "chancelant" } });
    expect(screen.getByText("1 sur 1 PNJ")).toBeVisible();
  });

  it("shows a rules failure inside the Pages that use rules only", async () => {
    q.rules.push(apiError("internalError", 500));
    mountWith(json(ruleSample()));
    const npcs = await openNpcs();
    const alert = await within(npcs).findByRole("alert");
    expect(alert).toHaveTextContent("Règles indisponibles");
    expect(alert).toHaveTextContent("Erreur interne du serveur");
    expect(within(npcs).getByRole("button", { name: "Knight" })).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Scénario" }));
    const scenario = screen.getByRole("tabpanel", { name: "Scénario" });
    expect(within(scenario).queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Règles" }));
    const dlg = screen.getByRole("dialog", { name: "Règles" });
    expect(within(dlg).getByRole("alert")).toHaveTextContent(
      "Règles indisponibles",
    );
  });

  it("shows /api/rules warnings in the warnings drawer", async () => {
    const rw = {
      path: "common/rules/x.json",
      code: "unknownRulesFile",
      params: {},
    };
    q.rules.push(rulesJson([], [rw]));
    mountWith(json(sample()));
    const b = await openWarnings();
    expect(b).toHaveTextContent("common/rules/x.jsonFichier de règles inconnu");
  });

  it("shows a talents failure inside the Pages that use talents only", async () => {
    q.talents.push(apiError("internalError", 500));
    mountWith(json(ruleSample()));
    const npcs = await openNpcs();
    const alert = await within(npcs).findByRole("alert");
    expect(alert).toHaveTextContent("Talents indisponibles");
    expect(alert).toHaveTextContent("Erreur interne du serveur");
    expect(within(npcs).getByRole("button", { name: "Knight" })).toBeVisible();
    expect(within(openTalents()).getByRole("alert")).toHaveTextContent(
      "Talents indisponibles",
    );
    fireEvent.click(screen.getByRole("tab", { name: "Scénario" }));
    const scenario = screen.getByRole("tabpanel", { name: "Scénario" });
    expect(within(scenario).queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an NPC failure inside the NPC and Combat Pages only", async () => {
    serveTalents(grit);
    mountWith(apiError("internalError", 500));
    const npcs = await openNpcs();
    const alert = await within(npcs).findByRole("alert");
    expect(alert).toHaveTextContent("PNJ indisponibles");
    expect(alert).toHaveTextContent("Erreur interne du serveur");
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    const combat = screen.getByRole("tabpanel", { name: "Combat" });
    expect(within(combat).getByRole("alert")).toHaveTextContent(
      "PNJ indisponibles",
    );
    const talents = openTalents();
    expect(within(talents).queryByRole("alert")).not.toBeInTheDocument();
    expect(within(talents).getByText("Cran")).toBeVisible();
  });

  it("shows /api/talents warnings in the warnings drawer", async () => {
    const tw = {
      path: "common/talents/core.json",
      code: "unknownRule",
      params: { ref: "states:nope" },
    };
    q.talents.push(talentsJson([], [tw]));
    mountWith(json(sample()));
    const b = await openWarnings();
    expect(b).toHaveTextContent("common/talents/core.json");
    expect(b).toHaveTextContent("states:nope");
  });

  it("renders interactive rule popups in Combat quick stats panel", async () => {
    mountWith(json(ruleSample()));
    await openNpcs();
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    fireEvent.click(screen.getByRole("button", { name: "Knight (1)" }));
    expect(openRule(screen.getByRole("complementary"))).toHaveTextContent("X");
  });

  it("opens Rules drawer even when no worlds exist in DATA_DIR", async () => {
    ruleSample();
    q.worlds.push(worldsJson([]));
    mountWith(json({ npcs: [], warnings: [] }));
    expect(
      await screen.findByText(/aucun monde trouvé.*DATA_DIR/i),
    ).toBeVisible();
    const rulesBtn = screen.getByRole("button", { name: "Règles" });
    expect(rulesBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(rulesBtn);
    expect(rulesBtn).toHaveAttribute("aria-expanded", "true");
    const dlg = screen.getByRole("dialog", { name: "Règles" });
    expect(within(dlg).getByText("Chancelant")).toBeVisible();
  });

  it("opens Rules drawer from Combat without losing state and restores focus on Escape", async () => {
    mountWith(json(ruleSample()));
    await openNpcs();
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    pickWorld("eberron");
    const rulesBtn = screen.getByRole("button", { name: "Règles" });
    rulesBtn.focus();
    fireEvent.click(rulesBtn);
    const dlg = screen.getByRole("dialog", { name: "Règles" });
    expect(within(dlg).getByText("Chancelant")).toBeVisible();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(rulesBtn).toHaveFocus();
    expect(rulesBtn).toHaveAttribute("aria-expanded", "false");
    expect(worldSelect()).toHaveValue("eberron");
    const panel = screen.getByRole("tabpanel", { name: "Combat" });
    expect(within(panel).getByText("Knight (1)")).toBeVisible();
  });

  const press = (key: string, init: KeyboardEventInit = {}) =>
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key,
      ...init,
    });

  it("switches Pages with 1 to 5 and remembers the choice", async () => {
    const first = mountWith(json(sample()));
    await screen.findByRole("tabpanel", { name: "Scénario" });
    press("3");
    expect(screen.getByRole("tabpanel", { name: "PNJ" })).toBeVisible();
    press("5");
    expect(
      screen.getByRole("tabpanel", { name: "Illustrations" }),
    ).toBeVisible();
    press("2");
    expect(screen.getByRole("tabpanel", { name: "Combat" })).toBeVisible();
    first.unmount();
    mountWith(json(sample()));
    expect(
      await screen.findByRole("tabpanel", { name: "Combat" }),
    ).toBeVisible();
  });

  it("focuses the PNJ search with /, and types / when already typing", async () => {
    mountWith(json(sample()));
    await openNpcs();
    press("/");
    expect(searchBox()).toHaveFocus();
    fireEvent.change(searchBox(), { target: { value: "a" } });
    press("/");
    expect(searchBox()).toHaveFocus();
  });

  it("focuses the Rules drawer search with / when the drawer is open", async () => {
    mountWith(json(ruleSample()));
    await openNpcs();
    press("r");
    const drawer = await screen.findByRole("dialog", { name: "Règles" });
    const rulesSearch = await within(drawer).findByRole("searchbox");
    press("/");
    expect(rulesSearch).toHaveFocus();
    expect(searchBox()).not.toHaveFocus();
  });

  it("types digits into a search field instead of switching Pages", async () => {
    serveTalents(grit);
    mountWith(json(sample()));
    const panel = await openNpcs();
    searchBox().focus();
    press("4");
    press("r");
    expect(within(panel).getByRole("searchbox")).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Talents" }));
    const talents = screen.getByRole("tabpanel", { name: "Talents" });
    within(talents).getByRole("searchbox").focus();
    press("1");
    expect(talents).toBeVisible();
    worldSelect().focus();
    press("3");
    expect(talents).toBeVisible();
  });

  it("ignores shortcuts held with Ctrl, Meta or Alt", async () => {
    mountWith(json(sample()));
    await screen.findByRole("tabpanel", { name: "Scénario" });
    for (const mod of ["ctrlKey", "metaKey", "altKey"]) {
      press("3", { [mod]: true });
      press("r", { [mod]: true });
    }
    expect(screen.getByRole("tabpanel", { name: "Scénario" })).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("toggles Règles with R and keeps it open across Page switches", async () => {
    mountWith(json(ruleSample()));
    await screen.findByRole("tabpanel", { name: "Scénario" });
    const rulesBtn = screen.getByRole("button", { name: "Règles" });
    press("r");
    expect(rulesBtn).toHaveAttribute("aria-expanded", "true");
    const drawer = screen.getByRole("dialog", { name: "Règles" });
    // The drawer takes focus itself, so the next R closes it.
    expect(drawer).toHaveFocus();
    press("r");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(rulesBtn).toHaveAttribute("aria-expanded", "false");
    press("r");
    press("2");
    expect(screen.getByRole("tabpanel", { name: "Combat" })).toBeVisible();
    expect(screen.getByRole("dialog", { name: "Règles" })).toBeVisible();
    screen.getByRole("searchbox", { name: "Rechercher des règles" }).focus();
    press("r");
    expect(screen.getByRole("dialog", { name: "Règles" })).toBeVisible();
    (document.activeElement as HTMLElement).blur();
    press("R");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes an open rule popup when a shortcut switches Pages", async () => {
    mountWith(json(ruleSample()));
    await openNpcs();
    fireEvent.click(screen.getByRole("button", { name: "Knight" }));
    const trigger = screen.getByRole("button", { name: "Chancelant" });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Chancelant" })).toBeVisible();
    press("2");
    expect(screen.getByRole("tabpanel", { name: "Combat" })).toBeVisible();
    expect(
      screen.queryByRole("dialog", { name: "Chancelant" }),
    ).not.toBeInTheDocument();
    press("3");
    expect(
      screen.queryByRole("dialog", { name: "Chancelant" }),
    ).not.toBeInTheDocument();
  });

  it("closes one Overlay per Escape, the last opened first", async () => {
    const spy = { ...npc("Spy", "faerun"), portrait: "s.png" };
    mountWith(json(sample({ npcs: [spy] })));
    await openNpcs();
    const zoom = screen.getByRole("button", {
      name: "Agrandir le portrait de Spy",
    });
    const rules = () => screen.queryByRole("dialog", { name: "Règles" });
    const portrait = () =>
      screen.queryByRole("dialog", { name: "Aperçu du portrait" });
    fireEvent.click(screen.getByRole("button", { name: "Règles" }));
    fireEvent.click(zoom);
    press("Escape");
    expect(portrait()).not.toBeInTheDocument();
    expect(rules()).toBeVisible();
    press("Escape");
    expect(rules()).not.toBeInTheDocument();
    fireEvent.click(zoom);
    press("r");
    press("Escape");
    expect(rules()).not.toBeInTheDocument();
    expect(portrait()).toBeVisible();
  });

  it("closes the newest popover first, then the zoom, then the drawer", async () => {
    const sample1 = ruleSample();
    const knight = sample1.npcs[0];
    mountWith(json({ ...sample1, npcs: [{ ...knight, portrait: "k.png" }] }));
    await openNpcs();
    fireEvent.click(screen.getByRole("button", { name: "Knight" }));
    const card = screen.getByRole("button", { name: "Chancelant" });
    const popup = () => screen.queryByRole("dialog", { name: "Chancelant" });
    const rules = () => screen.queryByRole("dialog", { name: "Règles" });
    const portrait = () =>
      screen.queryByRole("dialog", { name: "Aperçu du portrait" });
    fireEvent.click(screen.getByRole("button", { name: "Règles" }));
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Agrandir le portrait de Knight",
      })[0] as HTMLElement,
    );
    fireEvent.click(card);
    expect(popup()).toBeVisible();
    press("Escape");
    expect(popup()).not.toBeInTheDocument();
    expect(portrait()).toBeVisible();
    press("Escape");
    expect(portrait()).not.toBeInTheDocument();
    expect(rules()).toBeVisible();
    press("Escape");
    expect(rules()).not.toBeInTheDocument();
  });

  it("closes a pinned popover when the Rules drawer closes", async () => {
    mountWith(json(ruleSample()));
    await openNpcs();
    fireEvent.click(screen.getByRole("button", { name: "Knight" }));
    const trigger = screen.getByRole("button", { name: "Chancelant" });
    fireEvent.click(trigger);
    press("r");
    expect(screen.getByRole("dialog", { name: "Chancelant" })).toBeVisible();
    press("r");
    expect(
      screen.queryByRole("dialog", { name: "Chancelant" }),
    ).not.toBeInTheDocument();
  });

  it("leaves Escape to the browser when no Overlay is open", async () => {
    mountWith(json(sample()));
    await screen.findByRole("tabpanel", { name: "Scénario" });
    expect(press("Escape")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Règles" }));
    expect(press("Escape")).toBe(false);
    expect(press("Escape")).toBe(true);
  });

  it("acts once per keypress under StrictMode", async () => {
    q.npcs.push(json(sample()));
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    await screen.findByRole("tabpanel", { name: "Scénario" });
    press("r");
    expect(screen.getByRole("button", { name: "Règles" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  /** A `matchMedia` fake: `change` events carry `matches`, like the browser's. */
  const fakeSystemTheme = (dark: boolean) => {
    const listeners = new Set<(e: { matches: boolean }) => void>();
    const mql = {
      matches: dark,
      addEventListener: (_: "change", fn: (e: { matches: boolean }) => void) =>
        void listeners.add(fn),
      removeEventListener: (
        _: "change",
        fn: (e: { matches: boolean }) => void,
      ) => void listeners.delete(fn),
    };
    vi.stubGlobal("matchMedia", (query: string) => {
      // The PNJ Page asks for its own width query: wide, as in the default.
      if (query.startsWith("(min-width"))
        return {
          matches: true,
          addEventListener: () => {},
          removeEventListener: () => {},
        };
      expect(query).toBe("(prefers-color-scheme: dark)");
      return mql;
    });
    return {
      listeners,
      set: (next: boolean) =>
        act(() => {
          mql.matches = next;
          for (const fn of listeners) fn({ matches: next });
        }),
    };
  };
  describe("Language", () => {
    const htmlLang = () => document.documentElement.lang;
    beforeEach(() => document.documentElement.removeAttribute("lang"));

    it("is French on first load and switches with L, kept after a reload", async () => {
      const first = mountWith(json(sample()));
      await screen.findByRole("tabpanel", { name: "Scénario" });
      expect(htmlLang()).toBe("fr");
      press("l");
      expect(htmlLang()).toBe("en");
      expect(screen.getByRole("heading", { name: "GM Screen" })).toBeVisible();
      expect(screen.getByRole("tab", { name: "NPCs" })).toBeVisible();
      expect(screen.getByRole("tabpanel", { name: "Scenario" })).toBeVisible();
      expect(
        screen.getByText("Pick a world to show its scenario."),
      ).toBeVisible();
      first.unmount();
      mountWith(json(sample()));
      await screen.findByRole("tabpanel", { name: "Scenario" });
      expect(htmlLang()).toBe("en");
      press("L");
      expect(htmlLang()).toBe("fr");
    });

    it("shows the DATA_DIR banner in the current Language", async () => {
      q.worlds.push(apiError("dataDirUnreadable"));
      mountWith(json(sample()));
      const banner = await screen.findByRole("alert");
      expect(banner).toHaveTextContent("Le dossier DATA_DIR est illisible");
      press("l");
      expect(banner).toHaveTextContent(
        "The DATA_DIR folder cannot be readCheck DATA_DIR, then click Refresh.",
      );
    });

    it("shows a load failure inside a Page in the current Language", async () => {
      q.talents.push(apiError("internalError", 500));
      mountWith(json(sample()));
      const npcs = await openNpcs();
      press("l");
      expect(await within(npcs).findByRole("alert")).toHaveTextContent(
        "Talents unavailable: Internal server error",
      );
    });

    it("shows an Illustrations load failure inside its Page", async () => {
      q.illustrations.push(apiError("internalError", 500));
      mountWith(json(sample()));
      fireEvent.click(
        await screen.findByRole("tab", { name: "Illustrations" }),
      );
      const panel = screen.getByRole("tabpanel", { name: "Illustrations" });
      expect(await within(panel).findByRole("alert")).toHaveTextContent(
        "Illustrations indisponibles : Erreur interne du serveur",
      );
    });

    it("switches the Language from the FR/EN control", async () => {
      mountWith(json(sample()));
      await screen.findByRole("tabpanel", { name: "Scénario" });
      fireEvent.click(screen.getByRole("button", { name: "EN" }));
      expect(screen.getByRole("button", { name: "Refresh" })).toBeVisible();
      expect(localStorage.getItem("dm-display:language:v1")).toBe("en");
    });

    it("shows the refresh Toast in the current Language", async () => {
      const clock = createFakeTimers();
      q.npcs.push(json(sample()), json(sample()));
      render(<App timers={clock} />);
      await screen.findByRole("tabpanel", { name: "Scénario" });
      press("l");
      fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
      expect(await screen.findByText("Data reloaded")).toBeVisible();
    });
  });

  const htmlTheme = () => document.documentElement.dataset.theme;
  const themeButton = (name: string) => screen.getByRole("button", { name });

  describe("theme", () => {
    beforeEach(() => delete document.documentElement.dataset.theme);

    it("stays dark with no button and an inert T while the flag is off", async () => {
      fakeSystemTheme(false);
      localStorage.setItem("dm-display:theme:v1", "light");
      mountWith(json(sample()));
      await screen.findByRole("tabpanel", { name: "Scénario" });
      expect(htmlTheme()).toBe("dark");
      expect(screen.queryByRole("button", { name: /Thème/ })).toBeNull();
      press("t");
      expect(htmlTheme()).toBe("dark");
    });

    it("follows the system on first load and toggles with the button and T", async () => {
      fakeSystemTheme(false);
      q.npcs.push(json(sample()));
      render(<App themeToggleEnabled />);
      await screen.findByRole("tabpanel", { name: "Scénario" });
      expect(htmlTheme()).toBe("light");
      fireEvent.click(themeButton("Thème sombre"));
      expect(htmlTheme()).toBe("dark");
      expect(localStorage.getItem("dm-display:theme:v1")).toBe("dark");
      press("T");
      expect(htmlTheme()).toBe("light");
      expect(themeButton("Thème sombre")).toBeVisible();
      expect(localStorage.getItem("dm-display:theme:v1")).toBe("light");
    });

    it("follows system changes until the GM toggles, then keeps their choice", async () => {
      const system = fakeSystemTheme(false);
      q.npcs.push(json(sample()));
      const first = render(<App themeToggleEnabled />);
      await screen.findByRole("tabpanel", { name: "Scénario" });
      system.set(true);
      expect(htmlTheme()).toBe("dark");
      fireEvent.click(themeButton("Thème clair"));
      system.set(false);
      system.set(true);
      expect(htmlTheme()).toBe("light");
      first.unmount();
      q.npcs.push(json(sample()));
      render(<App themeToggleEnabled />);
      await screen.findByRole("tabpanel", { name: "Scénario" });
      expect(htmlTheme()).toBe("light");
    });

    it("subscribes to the system theme once under StrictMode", async () => {
      const system = fakeSystemTheme(false);
      q.npcs.push(json(sample()));
      const view = render(
        <StrictMode>
          <App themeToggleEnabled />
        </StrictMode>,
      );
      await screen.findByRole("tabpanel", { name: "Scénario" });
      expect(system.listeners.size).toBe(1);
      system.set(true);
      expect(htmlTheme()).toBe("dark");
      press("t");
      expect(htmlTheme()).toBe("light");
      view.unmount();
      expect(system.listeners.size).toBe(0);
    });
  });

  const grit: TalentRecord = {
    id: "grit",
    tier: 1,
    activation: "passive",
    ranked: true,
    isCustom: false,
    name: { fr: "Cran", en: "Grit" },
    description: { fr: "Stress +1.", en: "Strain +1." },
  };
  const openTalents = () => {
    fireEvent.click(screen.getByRole("tab", { name: "Talents" }));
    return screen.getByRole("tabpanel", { name: "Talents" });
  };

  it("goes to a talent from its popover: name searched, filters cleared, highlight until a change", async () => {
    const lure: TalentRecord = {
      ...grit,
      id: "lure",
      tier: 2,
      name: { fr: "Leurre", en: "Lure" },
      description: {
        fr: "Voir [[talents:grit]].",
        en: "See [[talents:grit]].",
      },
    };
    serveTalents(grit, lure);
    mountWith(json(sample()));
    const panel = openTalents();
    await within(panel).findByText("Leurre");
    fireEvent.change(within(panel).getByRole("combobox", { name: "Rang" }), {
      target: { value: "2" },
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Cran" }));
    fireEvent.click(screen.getByRole("button", { name: "Voir dans Talents" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(within(panel).getByRole("searchbox")).toHaveValue("Cran");
    expect(within(panel).getByRole("combobox", { name: "Rang" })).toHaveValue(
      "",
    );
    const [first] = within(panel).getAllByRole("article");
    expect(first).toHaveTextContent("Cran");
    expect(first).toHaveClass("border-accent");
    fireEvent.change(within(panel).getByRole("searchbox"), {
      target: { value: "Cra" },
    });
    expect(within(panel).getAllByRole("article")[0]).not.toHaveClass(
      "border-accent",
    );
  });

  it("renders all talents in FR regardless of world and preserves world on return", async () => {
    serveTalents(grit);
    mountWith(json(sample()));
    await openNpcs();
    pickWorld("eberron");
    const panel = openTalents();
    expect(within(panel).getByText("Tous les mondes (global)")).toBeVisible();
    expect(within(panel).getByText("Cran")).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "PNJ" }));
    expect(worldSelect()).toHaveValue("eberron");
  });

  it("shows talents in the screen Language, with no Talents toggle", async () => {
    serveTalents(grit);
    mountWith(json(sample()));
    await openNpcs();
    const panel = openTalents();
    expect(within(panel).queryByRole("group")).toBeNull();
    press("l");
    expect(screen.getByRole("heading", { name: "Grit" })).toBeVisible();
  });

  it("renders Talents tab even when zero worlds exist", async () => {
    serveTalents(grit);
    q.worlds.push(worldsJson([]));
    mountWith(json({ npcs: [], warnings: [] }));
    expect(
      await screen.findByText(/aucun monde trouvé.*DATA_DIR/i),
    ).toBeVisible();
    expect(within(openTalents()).getByText("Cran")).toBeVisible();
  });

  it("renders interactive rule popups inside Talents tab descriptions", async () => {
    const t = { ...grit, description: "[[states:staggered]]" };
    serveTalents(t);
    mountWith(json(ruleSample()));
    await openNpcs();
    expect(openRule(openTalents())).toHaveTextContent("X");
  });

  it("resolves talent popups in NPC cards and Combat stats in the screen Language", async () => {
    const t = [{ id: "grit", rank: 2 }];
    const data = sample({
      npcs: [{ ...npc("Knight", "faerun"), talents: t }],
    });
    serveTalents(grit);
    mountWith(json(data));
    await openNpcs();
    fireEvent.click(screen.getByRole("button", { name: "Knight" }));
    const npcTrigger = screen.getByRole("button", { name: "Cran 2" });
    fireEvent.mouseEnter(npcTrigger);
    expect(screen.getByRole("dialog", { name: "Cran" })).toHaveTextContent(
      "Stress +1.",
    );
    fireEvent.mouseLeave(npcTrigger);
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    press("l");
    fireEvent.click(screen.getByRole("button", { name: "Knight (1)" }));
    fireEvent.mouseEnter(
      within(screen.getByRole("complementary")).getByRole("button", {
        name: "Grit 2",
      }),
    );
    expect(screen.getByRole("dialog", { name: "Grit" })).toHaveTextContent(
      "Strain +1.",
    );
  });

  it("merges music warnings into the drawer and reloads /api/music on Refresh", async () => {
    const dw = { path: "faerun/npcs/bad.json", code: "notAFile", params: {} };
    const mw = (field: string) => ({
      path: "music.json",
      code: "invalidYoutubeUrl",
      params: { field },
    });
    const [mw1, mw2] = [mw("0.url"), mw("1.url")];
    q.music.push(musicJson([mw1]), musicJson([mw2]));
    mountWith(json(sample({ warnings: [dw] })), json(sample()));
    const b = await openWarnings(2);
    expect(b).toHaveTextContent(
      "faerun/npcs/bad.jsonCe n'est pas un fichiermusic.jsonURL YouTube invalide dans « 0.url »",
    );
    fireEvent.click(screen.getByRole("button", { name: "Actualiser" }));
    expect(await screen.findByText(/« 1\.url »/)).toBeVisible();
  });

  it("hides music bar when empty, shows it when tracks exist, and persists across tab and world changes", async () => {
    const first = mountWith(json(sample()));
    await openNpcs();
    expect(
      screen.queryByRole("region", { name: "Lecteur de musique" }),
    ).toBeNull();
    first.unmount();

    const t = {
      id: "g:t",
      title: "Tavern",
      videoId: "dQw4w9WgXcQ",
      world: null,
    };
    q.music.push(json({ tracks: [t], warnings: [] }));
    mountWith(json(sample()));
    const bar = await screen.findByRole("region", {
      name: "Lecteur de musique",
    });
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    pickWorld("eberron");
    expect(screen.getByRole("region", { name: "Lecteur de musique" })).toBe(
      bar,
    );
  });

  it("shows music bar with inline error on /api/music failure without blocking NPCs", async () => {
    q.music.push(apiError("dataDirUnreadable", 500));
    mountWith(json(sample()));
    expect(await openNpcs()).toBeVisible();
    const bar = await screen.findByRole("region", {
      name: "Lecteur de musique",
    });
    expect(within(bar).getByRole("status")).toHaveTextContent(
      "Le dossier DATA_DIR est illisible",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("picks a track from searchable list and keeps it playing across world changes", async () => {
    const mk = (id: string, title: string, world: string | null = null) => ({
      id,
      title,
      videoId: "dQw4w9WgXcQ",
      world,
    });
    const tracks = [
      mk("g:t", "Tavern"),
      mk("f:b", "Battle", "faerun"),
      mk("e:s", "Skyship", "eberron"),
    ];
    q.music.push(json({ tracks, warnings: [] }));
    mountWith(json(sample()));
    const bar = await screen.findByRole("region", {
      name: "Lecteur de musique",
    });
    fireEvent.click(
      within(bar).getByRole("button", { name: "Liste des pistes" }),
    );
    fireEvent.change(
      within(bar).getByRole("searchbox", { name: "Rechercher une piste" }),
      { target: { value: "bat" } },
    );
    fireEvent.click(within(bar).getByRole("button", { name: /Battle/ }));
    expect(within(bar).getByText("Battle")).toBeVisible();
    expect(
      within(bar).queryByRole("list", { name: "Liste des pistes" }),
    ).toBeNull();
    pickWorld("eberron");
    expect(within(bar).getByText("Battle")).toBeVisible();
    fireEvent.click(
      within(bar).getByRole("button", { name: "Liste des pistes" }),
    );
    fireEvent.keyDown(
      within(bar).getByRole("searchbox", { name: "Rechercher une piste" }),
      { key: "Escape" },
    );
    const labels = within(
      within(bar).getByRole("list", { name: "Liste des pistes" }),
    )
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(labels).toEqual(["TavernGlobal", "Skyshipeberron"]);
  });

  it("closes the track list with Escape in turn with the other Overlays", async () => {
    const t = {
      id: "g:t",
      title: "Tavern",
      videoId: "dQw4w9WgXcQ",
      world: null,
    };
    q.music.push(json({ tracks: [t], warnings: [] }));
    mountWith(json(sample()));
    const bar = await screen.findByRole("region", {
      name: "Lecteur de musique",
    });
    const toggle = within(bar).getByRole("button", {
      name: "Liste des pistes",
    });
    fireEvent.click(toggle);
    press("r");
    press("Escape");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      within(bar).getByRole("list", { name: "Liste des pistes" }),
    ).toBeVisible();
    within(bar)
      .getByRole("searchbox", { name: "Rechercher une piste" })
      .focus();
    press("Escape");
    expect(
      within(bar).queryByRole("list", { name: "Liste des pistes" }),
    ).toBeNull();
    expect(toggle).toHaveFocus();
  });
});
