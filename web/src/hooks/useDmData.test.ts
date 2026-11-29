import type { ApiDataResponse, NpcRecord } from "@dm-display/shared";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDmData } from "./useDmData";

const npc = (name: string): NpcRecord => ({
  id: `w/${name}.json`,
  world: "w",
  filename: `${name}.json`,
  name,
  type: "minion",
  characteristics: {
    brawn: 2,
    agility: 2,
    intellect: 2,
    cunning: 2,
    willpower: 2,
    presence: 2,
  },
  soak: 3,
  woundThreshold: 5,
  defense: { melee: 0, ranged: 0 },
  skills: [],
  talents: [],
  abilities: [],
  weapons: [],
  equipment: [],
});

const okJson = (body: ApiDataResponse) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

describe("useDmData", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads worlds, npcs, and warnings on mount", async () => {
    const payload: ApiDataResponse = {
      worlds: [{ name: "w", hasScenario: true }],
      npcs: [npc("Stormtrooper")],
      warnings: [{ world: "w", filename: "bad.json", message: "Invalid JSON" }],
    };
    fetchMock.mockResolvedValueOnce(okJson(payload));

    const { result } = renderHook(() => useDmData());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/data",
      expect.objectContaining({ cache: "no-store" }),
    );
    expect(result.current.worlds).toEqual(payload.worlds);
    expect(result.current.npcs).toEqual(payload.npcs);
    expect(result.current.warnings).toEqual(payload.warnings);
    expect(result.current.error).toBeNull();
  });

  it("surfaces error message from non-OK JSON response", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "DATA_DIR is not configured" }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const { result } = renderHook(() => useDmData());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("DATA_DIR is not configured");
  });

  it("falls back to HTTP status when error response is not JSON", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("Internal Server Error", { status: 500 }),
    );

    const { result } = renderHook(() => useDmData());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("Failed to load data (HTTP 500)");
  });

  it("surfaces network failure without crashing", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    const { result } = renderHook(() => useDmData());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("Failed to fetch");
  });

  it("re-fetches on refresh while keeping prior data during load", async () => {
    const first: ApiDataResponse = {
      worlds: [{ name: "w", hasScenario: false }],
      npcs: [npc("Scout")],
      warnings: [],
    };
    const second: ApiDataResponse = {
      worlds: [{ name: "w", hasScenario: true }],
      npcs: [npc("Vader")],
      warnings: [{ world: "w", filename: "x.json", message: "Bad field" }],
    };
    let resolveSecond!: (res: Response) => void;
    fetchMock.mockResolvedValueOnce(okJson(first)).mockReturnValueOnce(
      new Promise<Response>((r) => {
        resolveSecond = r;
      }),
    );

    const { result } = renderHook(() => useDmData());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let refreshPromise!: Promise<void>;
    act(() => {
      refreshPromise = result.current.refresh();
    });
    expect(result.current.isLoading).toBe(true);
    expect(result.current.npcs).toEqual(first.npcs);

    await act(async () => {
      resolveSecond(okJson(second));
      await refreshPromise;
    });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.npcs).toEqual(second.npcs);
    expect(result.current.warnings).toEqual(second.warnings);
  });
});
