import type { ApiMusicResponse } from "@dm-display/shared";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMusic } from "./resources";

const json = (body: unknown, status = 200) => Response.json(body, { status });
const payload = (title: string, m?: string): ApiMusicResponse => ({
  tracks: [{ id: `g/${title}`, title, videoId: "dQw4w9WgXcQ", world: null }],
  warnings: m ? [{ path: "music.json", code: m, params: {} }] : [],
});
const deferred = () => {
  let resolve!: (res: Response) => void;
  const promise = new Promise<Response>((r) => void (resolve = r));
  return { promise, resolve };
};

describe("useMusic", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => vi.stubGlobal("fetch", fetchMock.mockReset()));
  afterEach(() => vi.unstubAllGlobals());
  const mock = (...rs: (Response | Promise<Response>)[]) =>
    rs.forEach((r) => fetchMock.mockReturnValueOnce(Promise.resolve(r)));
  const load = async () => {
    const h = renderHook(() => useMusic());
    await waitFor(() => expect(h.result.current.isLoading).toBe(false));
    return h;
  };
  const start = (fn: () => Promise<unknown>) => {
    let p!: Promise<unknown>;
    act(() => void (p = fn()));
    return p;
  };

  it("loads tracks and warnings on mount", async () => {
    const d = payload("Tavern", "Invalid URL");
    mock(json(d));
    const { result } = await load();
    const init = expect.objectContaining({ cache: "no-store" });
    expect(fetchMock).toHaveBeenCalledWith("/api/music", init);
    expect(result.current).toMatchObject({ ...d, error: null });
  });

  it("keeps the code and params of an error body", async () => {
    mock(json({ error: { code: "dataDirMissing", params: {} } }, 503));
    const msg = { code: "dataDirMissing", params: {} };
    expect((await load()).result.current.error).toEqual(msg);
  });

  it("keeps a code the catalog does not know", async () => {
    mock(json({ error: { code: "newCode", params: {} } }, 503));
    const msg = { code: "newCode", params: {} };
    expect((await load()).result.current.error).toEqual(msg);
  });

  it("falls back to HTTP status when error response is not JSON", async () => {
    mock(new Response("boom", { status: 500 }));
    const msg = { code: "network.httpError", params: { status: 500 } };
    expect((await load()).result.current.error).toEqual(msg);
  });

  it("reports an error when /api/music is malformed", async () => {
    mock(json({ tracks: [{ title: "No id" }] }));
    const msg = { code: "network.invalidResponse", params: {} };
    expect((await load()).result.current.error).toEqual(msg);
  });

  it("surfaces network failure without crashing", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    expect((await load()).result.current.error).toEqual({
      code: "network.unreachable",
      params: {},
    });
  });

  it("re-fetches on refresh while keeping prior tracks during load", async () => {
    const [a, b] = [payload("Tavern"), payload("Battle", "Bad")];
    const next = deferred();
    mock(json(a), next.promise);
    const { result: r } = await load();
    const pending = start(r.current.refresh);
    expect(r.current.isLoading).toBe(true);
    expect(r.current.tracks).toEqual(a.tracks);
    await act(async () => (next.resolve(json(b)), await pending));
    expect(r.current).toMatchObject({ ...b, isLoading: false });
  });

  it("clears previous error when refresh succeeds", async () => {
    const d = payload("Boss");
    mock(json({ error: { code: "internalError", params: {} } }, 500), json(d));
    const { result: r } = await load();
    expect(r.current.error).toEqual({ code: "internalError", params: {} });
    expect(await act(() => r.current.refresh())).toBe("ok");
    expect(r.current).toMatchObject({ ...d, error: null, isLoading: false });
  });

  it("aborts earlier request and ignores stale response on overlapping refresh", async () => {
    const [p1, p2, fresh] = [deferred(), deferred(), payload("Fresh")];
    mock(p1.promise, p2.promise);
    const { result: r } = renderHook(() => useMusic());
    const sig1 = fetchMock.mock.calls[0]?.[1]?.signal;
    const r2 = start(r.current.refresh);
    expect(sig1?.aborted).toBe(true);
    await act(async () => (p2.resolve(json(fresh)), await r2));
    await act(async () => p1.resolve(json(payload("Stale"))));
    expect(r.current.tracks).toEqual(fresh.tracks);
  });

  it("aborts in-flight request on unmount", () => {
    const pending = deferred();
    mock(pending.promise);
    const { unmount } = renderHook(() => useMusic());
    const sig = fetchMock.mock.calls[0]?.[1]?.signal;
    expect(sig?.aborted).toBe(false);
    unmount();
    expect(sig?.aborted).toBe(true);
    pending.resolve(json(payload("Late")));
  });
});
