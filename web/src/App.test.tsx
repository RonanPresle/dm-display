import {
  npcSchema,
  type ApiDataResponse,
  type NpcRecord,
} from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

const json = (body: unknown, status = 200) => Response.json(body, { status });

const npc = (id: string, world: string): NpcRecord => ({
  ...npcSchema.parse({
    name: id,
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
  id: `${world}/${id}`,
  world,
  filename: `${id}.json`,
});

const sample = (overrides: Partial<ApiDataResponse> = {}): ApiDataResponse => ({
  worlds: ["faerun", "eberron"].map((name) => ({ name, hasScenario: false })),
  npcs: [npc("a", "faerun"), npc("b", "faerun"), npc("c", "eberron")],
  warnings: [],
  ...overrides,
});

const worldSelect = () =>
  screen.getByRole("combobox", { name: "World filter" });
const pickWorld = (value: string) =>
  fireEvent.change(worldSelect(), { target: { value } });

describe("App", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => vi.stubGlobal("fetch", fetchMock.mockReset()));
  afterEach(() => vi.unstubAllGlobals());

  const mountWith = (...responses: Response[]) => {
    for (const r of responses) fetchMock.mockResolvedValueOnce(r);
    return render(<App />);
  };

  it("renders shell defaulting to NPCs tab, All worlds, and loaded NPC count", async () => {
    const { container } = mountWith(json(sample()));
    const panel = await screen.findByRole("tabpanel", { name: "NPCs" });
    expect(container.firstElementChild).toHaveClass(
      "min-h-screen",
      "bg-slate-950",
      "text-slate-100",
    );
    expect(screen.getByRole("heading", { name: "DM Display" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "NPCs" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(worldSelect()).toHaveValue("");
    expect(within(panel).getByText("All worlds")).toBeVisible();
    expect(within(panel).getByText("3 NPCs")).toBeVisible();
  });

  it("shows a loading state during the initial fetch", () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    render(<App />);
    expect(screen.getByText("Loading data…")).toBeVisible();
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
  });

  it("scopes the NPC count when selecting a world", async () => {
    mountWith(json(sample()));
    const panel = await screen.findByRole("tabpanel", { name: "NPCs" });
    pickWorld("eberron");
    expect(within(panel).getByText("eberron")).toBeVisible();
    expect(within(panel).getByText("1 NPCs")).toBeVisible();
  });

  it("switches tabs while preserving the selected world filter", async () => {
    mountWith(json(sample()));
    await screen.findByRole("tabpanel", { name: "NPCs" });
    pickWorld("faerun");
    for (const tab of ["Combat", "Scenario", "NPCs"]) {
      fireEvent.click(screen.getByRole("tab", { name: tab }));
      const panel = screen.getByRole("tabpanel", { name: tab });
      expect(within(panel).getByRole("heading", { name: tab })).toBeVisible();
      expect(within(panel).getByText("faerun")).toBeVisible();
    }
    expect(worldSelect()).toHaveValue("faerun");
  });

  it("displays non-blocking warnings alongside the active screen", async () => {
    const warnings = [
      { world: "faerun", filename: "bad.json", message: "Invalid JSON" },
    ];
    mountWith(json(sample({ warnings })));
    expect(await screen.findByRole("tabpanel", { name: "NPCs" })).toBeVisible();
    const banner = screen.getByRole("region", { name: "Data warnings" });
    expect(banner).toHaveTextContent("faerun/bad.json: Invalid JSON");
  });

  it("shows error alert on 503 and recovers when Refresh is clicked", async () => {
    mountWith(json({ error: "DATA_DIR missing" }, 503), json(sample()));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("DATA_DIR missing");
    expect(alert).toHaveTextContent(/DATA_DIR.*Refresh/i);
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByRole("tabpanel", { name: "NPCs" })).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("resets world filter to All worlds when selected world vanishes on refresh", async () => {
    const next = sample({
      worlds: [{ name: "faerun", hasScenario: false }],
      npcs: [npc("a", "faerun")],
    });
    mountWith(json(sample()), json(next));
    const panel = await screen.findByRole("tabpanel", { name: "NPCs" });
    pickWorld("eberron");
    expect(worldSelect()).toHaveValue("eberron");
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await within(panel).findByText("All worlds")).toBeVisible();
    expect(worldSelect()).toHaveValue("");
    expect(within(panel).getByText("1 NPCs")).toBeVisible();
  });

  it("displays an empty prompt when zero worlds are returned", async () => {
    mountWith(json({ worlds: [], npcs: [], warnings: [] }));
    expect(await screen.findByText(/no worlds found.*DATA_DIR/i)).toBeVisible();
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
  });

  it("renders NPC cards filtered by world and toggles world badges", async () => {
    mountWith(json(sample()));
    const panel = await screen.findByRole("tabpanel", { name: "NPCs" });
    expect(within(panel).getAllByRole("article")).toHaveLength(3);
    expect(within(panel).getAllByText("faerun")).toHaveLength(2);
    expect(within(panel).getByText("eberron")).toBeVisible();

    pickWorld("eberron");
    const card = within(panel).getByRole("article");
    expect(within(card).getByRole("button", { name: "c" })).toBeVisible();
    expect(within(card).queryByText("eberron")).not.toBeInTheDocument();
  });

  const searchBox = () =>
    screen.getByRole("searchbox", { name: "Search NPCs" });

  it("combines live search with World filter and restores world NPCs when cleared", async () => {
    mountWith(json(sample()));
    const panel = await screen.findByRole("tabpanel", { name: "NPCs" });
    pickWorld("faerun");
    fireEvent.change(searchBox(), { target: { value: "b" } });
    expect(within(panel).getByText("1 of 2 NPCs")).toBeVisible();
    expect(within(panel).getAllByRole("article")).toHaveLength(1);
    fireEvent.click(within(panel).getByRole("button", { name: "Clear" }));
    expect(within(panel).getByText("2 NPCs")).toBeVisible();
    expect(within(panel).getAllByRole("article")).toHaveLength(2);
  });

  it("persists search query across World filter changes and tab switches", async () => {
    mountWith(json(sample()));
    const panel = await screen.findByRole("tabpanel", { name: "NPCs" });
    fireEvent.change(searchBox(), { target: { value: "b" } });
    pickWorld("eberron");
    expect(searchBox()).toHaveValue("b");
    expect(within(panel).getByText('No NPCs match "b".')).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Combat" }));
    fireEvent.click(screen.getByRole("tab", { name: "NPCs" }));
    expect(searchBox()).toHaveValue("b");
  });

  const portraitSample = () =>
    sample({
      npcs: [
        {
          ...npc("spy", "faerun"),
          name: "Secret Spy",
          portrait: "spy.png",
          notes: "DM secret",
        },
      ],
    });

  it("opens a player-safe image-only portrait modal when clicking an NPC portrait", async () => {
    mountWith(json(portraitSample()));
    const btn = await screen.findByRole("button", {
      name: "Zoom portrait of Secret Spy",
    });
    fireEvent.click(btn);
    const dlg = screen.getByRole("dialog", { name: "Portrait preview" });
    expect(
      within(dlg).getByRole("img", { name: "NPC portrait" }),
    ).toHaveAttribute("src", "/api/worlds/faerun/assets/spy.png");
    expect(dlg).toHaveTextContent("");
    expect(
      within(dlg).queryByText(/Secret Spy|DM secret|Soak/),
    ).not.toBeInTheDocument();
  });

  it("closes the portrait modal via Escape and backdrop click and restores focus", async () => {
    mountWith(json(portraitSample()));
    const btn = await screen.findByRole("button", {
      name: "Zoom portrait of Secret Spy",
    });
    btn.focus();
    fireEvent.click(btn);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(btn).toHaveFocus();
    fireEvent.click(btn);
    fireEvent.click(screen.getByRole("dialog", { name: "Portrait preview" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(btn).toHaveFocus();
  });
});
