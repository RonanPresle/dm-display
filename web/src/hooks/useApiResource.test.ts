import { act, renderHook, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { useApiResource } from "./useApiResource";

const json = (body: unknown, status = 200) => Response.json(body, { status });
const itemsSchema = z.object({ items: z.array(z.string()) });
const EMPTY = { items: [] };
const body = (...items: string[]) => ({ items });

const deferred = () => {
  let resolve!: (res: Response) => void;
  const promise = new Promise<Response>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

const startRefresh = (refresh: () => Promise<unknown>) => {
  let promise!: Promise<unknown>;
  act(() => {
    promise = refresh();
  });
  return promise;
};

const useItems = () => useApiResource("/api/items", itemsSchema, EMPTY);

describe("useApiResource", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => vi.stubGlobal("fetch", fetchMock.mockReset()));
  afterEach(() => vi.unstubAllGlobals());

  const renderLoaded = async () => {
    const hook = renderHook(useItems);
    await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
    return hook;
  };

  it("loads its endpoint without cache on mount", async () => {
    fetchMock.mockResolvedValueOnce(json(body("a")));
    const { result } = await renderLoaded();
    const init = expect.objectContaining({ cache: "no-store" });
    expect(fetchMock).toHaveBeenCalledWith("/api/items", init);
    expect(result.current).toMatchObject({ ...body("a"), error: null });
  });

  it("keeps the code and params of an error body", async () => {
    const error = { code: "dataDirUnreadable", params: {} };
    fetchMock.mockResolvedValueOnce(json({ error }, 503));
    const { result } = await renderLoaded();
    expect(result.current.error).toEqual({
      code: "dataDirUnreadable",
      params: {},
    });
  });

  it("falls back to the HTTP status when the error body is not JSON", async () => {
    fetchMock.mockResolvedValueOnce(new Response("boom", { status: 500 }));
    const { result } = await renderLoaded();
    expect(result.current.error).toEqual({
      code: "network.httpError",
      params: { status: 500 },
    });
  });

  it("surfaces a network failure without crashing", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const { result } = await renderLoaded();
    expect(result.current.error).toEqual({
      code: "network.unreachable",
      params: {},
    });
  });

  it("re-fetches on refresh while keeping prior data during the load", async () => {
    const next = deferred();
    fetchMock.mockResolvedValueOnce(json(body("a")));
    fetchMock.mockReturnValueOnce(next.promise);
    const { result: r } = await renderLoaded();
    const pending = startRefresh(r.current.refresh);
    expect(r.current).toMatchObject({ isLoading: true, ...body("a") });
    await act(async () => {
      next.resolve(json(body("b")));
      await pending;
    });
    expect(r.current).toMatchObject({ isLoading: false, ...body("b") });
  });

  it("clears the previous error when a refresh succeeds", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ error: { code: "internalError", params: {} } }, 500),
    );
    fetchMock.mockResolvedValueOnce(json(body("a")));
    const { result: r } = await renderLoaded();
    expect(r.current.error).toEqual({ code: "internalError", params: {} });
    expect(await act(() => r.current.refresh())).toBe("ok");
    expect(r.current).toMatchObject({ ...body("a"), error: null });
  });

  it("reports an error and keeps prior data when the body is malformed", async () => {
    fetchMock.mockResolvedValueOnce(json(body("a")));
    fetchMock.mockResolvedValueOnce(json({ items: [1] }));
    const { result: r } = await renderLoaded();
    expect(await act(() => r.current.refresh())).toBe("failed");
    expect(r.current.error).toEqual({
      code: "network.invalidResponse",
      params: {},
    });
    expect(r.current.items).toEqual(body("a").items);
  });

  it("aborts the earlier request and ignores its stale response on overlapping refresh", async () => {
    const [first, second] = [deferred(), deferred()];
    fetchMock.mockReturnValueOnce(first.promise);
    fetchMock.mockReturnValueOnce(second.promise);
    const { result: r } = renderHook(useItems);
    const signal1 = fetchMock.mock.calls[0]?.[1]?.signal;
    const r2 = startRefresh(r.current.refresh);
    expect(signal1?.aborted).toBe(true);
    await act(async () => {
      second.resolve(json(body("fresh")));
      await r2;
    });
    await act(async () => first.resolve(json(body("stale"))));
    expect(r.current.items).toEqual(body("fresh").items);
  });

  it("aborts the in-flight request on unmount", () => {
    const pending = deferred();
    fetchMock.mockReturnValueOnce(pending.promise);
    const { unmount } = renderHook(useItems);
    const signal = fetchMock.mock.calls[0]?.[1]?.signal;
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
    pending.resolve(json(body("late")));
  });

  it("loads once usable data under StrictMode's double mount", async () => {
    fetchMock.mockImplementation(async () => json(body("a")));
    const { result } = renderHook(useItems, { wrapper: StrictMode });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current).toMatchObject({ ...body("a"), error: null });
    const signals = fetchMock.mock.calls.map((c) => c[1]?.signal?.aborted);
    expect(signals.at(-1)).toBe(false);
  });
});
