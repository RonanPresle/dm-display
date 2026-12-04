import type { ApiMusicResponse } from "@dm-display/shared";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMusic } from "./useMusic";

const json = (body: unknown, status = 200) => Response.json(body, { status });

const payload = (title: string, warn?: string): ApiMusicResponse => ({
  tracks: [
    { id: `global/${title}`, title, videoId: "dQw4w9WgXcQ", world: null },
  ],
  warnings: warn
    ? [{ world: "global", filename: "music.json", message: warn }]
    : [],
});

const deferred = () => {
  let resolve!: (res: Response) => void;
  const promise = new Promise<Response>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

const startRefresh = (refresh: () => Promise<void>) => {
  let promise!: Promise<void>;
  act(() => {
    promise = refresh();
  });
  return promise;
};

describe("useMusic", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => vi.stubGlobal("fetch", fetchMock.mockReset()));
  afterEach(() => vi.unstubAllGlobals());

  const renderLoaded = async () => {
    const hook = renderHook(() => useMusic());
    await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
    return hook;
  };

  it("loads tracks and warnings on mount", async () => {
    const d = payload("Tavern", "Invalid URL");
    fetchMock.mockResolvedValueOnce(json(d));
    const { result } = await renderLoaded();
    const init = expect.objectContaining({ cache: "no-store" });
    expect(fetchMock).toHaveBeenCalledWith("/api/music", init);
    expect(result.current).toMatchObject({ ...d, error: null });
  });

  it("surfaces error message from non-OK JSON response", async () => {
    fetchMock.mockResolvedValueOnce(json({ error: "DATA_DIR missing" }, 503));
    const { result } = await renderLoaded();
    expect(result.current.error).toBe("DATA_DIR missing");
  });

  it("falls back to HTTP status when error response is not JSON", async () => {
    fetchMock.mockResolvedValueOnce(new Response("boom", { status: 500 }));
    const { result } = await renderLoaded();
    expect(result.current.error).toBe("Failed to load music (HTTP 500)");
  });

  it("surfaces network failure without crashing", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const { result } = await renderLoaded();
    expect(result.current.error).toBe("Failed to fetch");
  });

  it("re-fetches on refresh while keeping prior tracks during load", async () => {
    const [first, second] = [payload("Tavern"), payload("Battle", "Bad url")];
    const next = deferred();
    fetchMock.mockResolvedValueOnce(json(first));
    fetchMock.mockReturnValueOnce(next.promise);
    const { result: r } = await renderLoaded();
    const pending = startRefresh(r.current.refresh);
    expect(r.current.isLoading).toBe(true);
    expect(r.current.tracks).toEqual(first.tracks);
    await act(async () => {
      next.resolve(json(second));
      await pending;
    });
    expect(r.current).toMatchObject({ ...second, isLoading: false });
  });

  it("clears previous error when refresh succeeds", async () => {
    const d = payload("Boss");
    fetchMock.mockResolvedValueOnce(json({ error: "offline" }, 503));
    fetchMock.mockResolvedValueOnce(json(d));
    const { result: r } = await renderLoaded();
    expect(r.current.error).toBe("offline");
    await act(() => r.current.refresh());
    expect(r.current).toMatchObject({ ...d, error: null, isLoading: false });
  });

  it("aborts earlier request and ignores stale response on overlapping refresh", async () => {
    const [first, second, fresh] = [deferred(), deferred(), payload("Fresh")];
    fetchMock.mockReturnValueOnce(first.promise);
    fetchMock.mockReturnValueOnce(second.promise);
    const { result: r } = renderHook(() => useMusic());
    const signal1 = fetchMock.mock.calls[0]?.[1]?.signal;
    const r2 = startRefresh(r.current.refresh);
    expect(signal1?.aborted).toBe(true);
    await act(async () => {
      second.resolve(json(fresh));
      await r2;
    });
    await act(async () => first.resolve(json(payload("Stale"))));
    expect(r.current.tracks).toEqual(fresh.tracks);
  });

  it("aborts in-flight request on unmount", () => {
    const pending = deferred();
    fetchMock.mockReturnValueOnce(pending.promise);
    const { unmount } = renderHook(() => useMusic());
    const signal = fetchMock.mock.calls[0]?.[1]?.signal;
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
    pending.resolve(json(payload("Late")));
  });
});
