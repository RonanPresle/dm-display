import type { ApiDataResponse, NpcRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

const json = (body: unknown, status = 200) => Response.json(body, { status });

const npc = (id: string, world: string): NpcRecord =>
  ({ id, world, filename: `${id}.json`, name: id }) as NpcRecord;

const sampleData = (): ApiDataResponse => ({
  worlds: [
    { name: "faerun", hasScenario: false },
    { name: "eberron", hasScenario: true },
  ],
  npcs: [npc("a", "faerun"), npc("b", "faerun"), npc("c", "eberron")],
  warnings: [],
});

describe("App", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => vi.stubGlobal("fetch", fetchMock.mockReset()));
  afterEach(() => vi.unstubAllGlobals());

  it("renders shell defaulting to NPCs tab, All worlds, and loaded NPC count", async () => {
    fetchMock.mockResolvedValueOnce(json(sampleData()));
    const { container } = render(<App />);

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
    expect(screen.getByRole("combobox", { name: "World filter" })).toHaveValue(
      "",
    );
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
    fetchMock.mockResolvedValueOnce(json(sampleData()));
    render(<App />);
    const panel = await screen.findByRole("tabpanel", { name: "NPCs" });

    fireEvent.change(screen.getByRole("combobox", { name: "World filter" }), {
      target: { value: "eberron" },
    });

    expect(within(panel).getByText("eberron")).toBeVisible();
    expect(within(panel).getByText("1 NPCs")).toBeVisible();
  });

  it("switches tabs while preserving the selected world filter", async () => {
    fetchMock.mockResolvedValueOnce(json(sampleData()));
    render(<App />);
    await screen.findByRole("tabpanel", { name: "NPCs" });

    fireEvent.change(screen.getByRole("combobox", { name: "World filter" }), {
      target: { value: "faerun" },
    });

    for (const tab of ["Combat", "Scenario", "NPCs"]) {
      fireEvent.click(screen.getByRole("tab", { name: tab }));
      const panel = screen.getByRole("tabpanel", { name: tab });
      expect(within(panel).getByRole("heading", { name: tab })).toBeVisible();
      expect(within(panel).getByText("faerun")).toBeVisible();
    }
    expect(screen.getByRole("combobox", { name: "World filter" })).toHaveValue(
      "faerun",
    );
  });

  it("displays non-blocking warnings alongside the active screen", async () => {
    const data = {
      ...sampleData(),
      warnings: [
        { world: "faerun", filename: "bad.json", message: "Invalid JSON" },
      ],
    };
    fetchMock.mockResolvedValueOnce(json(data));
    render(<App />);

    expect(await screen.findByRole("tabpanel", { name: "NPCs" })).toBeVisible();
    const banner = screen.getByRole("region", { name: "Data warnings" });
    expect(banner).toHaveTextContent("faerun/bad.json: Invalid JSON");
  });

  it("shows error alert on 503 and recovers when Refresh is clicked", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ error: "DATA_DIR missing" }, 503))
      .mockResolvedValueOnce(json(sampleData()));
    render(<App />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("DATA_DIR missing");
    expect(alert).toHaveTextContent(/DATA_DIR.*Refresh/i);

    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByRole("tabpanel", { name: "NPCs" })).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("resets world filter to All worlds when selected world vanishes on refresh", async () => {
    const next: ApiDataResponse = {
      worlds: [{ name: "faerun", hasScenario: false }],
      npcs: [npc("a", "faerun")],
      warnings: [],
    };
    fetchMock
      .mockResolvedValueOnce(json(sampleData()))
      .mockResolvedValueOnce(json(next));
    render(<App />);
    const panel = await screen.findByRole("tabpanel", { name: "NPCs" });
    const select = screen.getByRole("combobox", { name: "World filter" });

    fireEvent.change(select, { target: { value: "eberron" } });
    expect(select).toHaveValue("eberron");

    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await within(panel).findByText("All worlds")).toBeVisible();
    expect(select).toHaveValue("");
    expect(within(panel).getByText("1 NPCs")).toBeVisible();
  });

  it("displays an empty prompt when zero worlds are returned", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ worlds: [], npcs: [], warnings: [] }),
    );
    render(<App />);

    expect(await screen.findByText(/no worlds found.*DATA_DIR/i)).toBeVisible();
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
  });
});
