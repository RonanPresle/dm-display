import type { ApiMusicResponse } from "@dm-display/shared";
import { renderHook, waitFor } from "@testing-library/react";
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
});
