import type { ApiDataResponse, NpcRecord } from "@dm-display/shared";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDmData } from "./useDmData";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const payload = (name: string, warning?: string): ApiDataResponse => ({
  worlds: [{ name: "w", hasScenario: Boolean(warning) }],
  npcs: [{ id: name, world: "w", filename: `${name}.json`, name } as NpcRecord],
  warnings: warning
    ? [{ world: "w", filename: "bad.json", message: warning }]
    : [],
});

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

describe("useDmData", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("loads worlds, npcs, and warnings on mount", async () => {
    const data = payload("Stormtrooper", "Invalid JSON");
    fetchMock.mockResolvedValueOnce(json(data));
    const { result } = renderHook(() => useDmData());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/data",
      expect.objectContaining({ cache: "no-store" }),
    );
    expect(result.current).toMatchObject({ ...data, error: null });
  });

  it("surfaces error message from non-OK JSON response", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ error: "DATA_DIR is not configured" }, 503),
    );
    const { result } = renderHook(() => useDmData());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("DATA_DIR is not configured");
  });

  it("falls back to HTTP status when error response is not JSON", async () => {
    fetchMock.mockResolvedValueOnce(new Response("boom", { status: 500 }));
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
    const first = payload("Scout");
    const second = payload("Vader", "Bad field");
    const next = deferred<Response>();
    fetchMock
      .mockResolvedValueOnce(json(first))
      .mockReturnValueOnce(next.promise);
    const { result } = renderHook(() => useDmData());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.refresh();
    });
    expect(result.current.isLoading).toBe(true);
    expect(result.current.npcs).toEqual(first.npcs);
    await act(async () => {
      next.resolve(json(second));
      await pending;
    });
    expect(result.current).toMatchObject({ ...second, isLoading: false });
  });

  it("clears previous error when refresh succeeds", async () => {
    const data = payload("Boba");
    fetchMock
      .mockResolvedValueOnce(json({ error: "offline" }, 503))
      .mockResolvedValueOnce(json(data));
    const { result } = renderHook(() => useDmData());
    await waitFor(() => expect(result.current.error).toBe("offline"));
    await act(() => result.current.refresh());
    expect(result.current).toMatchObject({
      ...data,
      error: null,
      isLoading: false,
    });
  });
});
