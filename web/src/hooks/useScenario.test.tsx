import { act, renderHook, waitFor } from "@testing-library/react";
import { StrictMode, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Fetch } from "../utils/apiResponse";
import { useScenario } from "./useScenario";

const json = (body: unknown, status = 200) => Response.json(body, { status });
const scenario = (markdown: string) =>
  json({ scenario: { markdown }, warnings: [] });
const notFound = () => json({ error: { code: "notFound", params: {} } }, 404);
const wrapper = ({ children }: { children: ReactNode }) => (
  <StrictMode>{children}</StrictMode>
);

describe("useScenario", () => {
  const bodies = new Map<string, (() => Response)[]>();
  const fetchMock = vi.fn<Fetch>();
  const serve = (world: string, ...rs: (() => Response)[]) =>
    bodies.set(world, rs);
  const urls = () => fetchMock.mock.calls.map(([u]) => u);
  beforeEach(() => {
    bodies.clear();
    fetchMock.mockReset().mockImplementation((u) => {
      const world = decodeURIComponent(u.split("/")[3] ?? "");
      const next = bodies.get(world)?.shift();
      return next
        ? Promise.resolve(next())
        : Promise.reject(new Error("no route"));
    });
  });
  const mount = (world: string) =>
    renderHook(({ w }) => useScenario(w, fetchMock), {
      wrapper,
      initialProps: { w: world },
    });
  const shown = (r: { current: ReturnType<typeof useScenario> }) =>
    r.current.state.kind;

  it("asks to pick a World and fetches nothing for All worlds", () => {
    const { result } = mount("");
    expect(result.current.state).toEqual({ kind: "pickWorld" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches the selected World's Scenario on demand", async () => {
    serve("eldoria", () => scenario("# Eldoria"));
    const { result } = mount("eldoria");
    expect(shown(result)).toBe("loading");
    await waitFor(() => expect(shown(result)).toBe("ok"));
    expect(result.current.state).toMatchObject({ markdown: "# Eldoria" });
    expect(urls()).toContain("/api/worlds/eldoria/scenario");
  });

  it("shows what a write answered before the refresh returns", async () => {
    serve("a", notFound);
    const { result } = mount("a");
    await waitFor(() => expect(shown(result)).toBe("absent"));
    act(() => {
      result.current.saved("a", {
        scenario: { markdown: "New" },
        warnings: [],
      });
    });
    expect(result.current.state).toMatchObject({ markdown: "New" });
  });

  it("keeps each World's copy: going back does not fetch again", async () => {
    serve("a", () => scenario("A"));
    serve("b", () => scenario("B"));
    const { result, rerender } = mount("a");
    await waitFor(() => expect(shown(result)).toBe("ok"));
    rerender({ w: "b" });
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ markdown: "B" }),
    );
    const calls = fetchMock.mock.calls.length;
    rerender({ w: "a" });
    expect(result.current.state).toMatchObject({ markdown: "A" });
    expect(fetchMock).toHaveBeenCalledTimes(calls);
  });

  it("reports a World without scenario.md as absent", async () => {
    serve("frostholm", notFound);
    const { result } = mount("frostholm");
    await waitFor(() => expect(shown(result)).toBe("absent"));
  });

  it("reports a failed request as an error code, without throwing", async () => {
    serve("eldoria", () =>
      json({ error: { code: "internalError", params: {} } }, 500),
    );
    const { result } = mount("eldoria");
    await waitFor(() => expect(shown(result)).toBe("error"));
    expect(result.current.state).toMatchObject({
      error: { code: "internalError" },
    });
  });

  it("refetches the selected World on refresh and drops the others", async () => {
    serve(
      "a",
      () => scenario("A1"),
      () => scenario("A2"),
    );
    serve(
      "b",
      () => scenario("B1"),
      () => scenario("B2"),
    );
    const { result, rerender } = mount("a");
    await waitFor(() => expect(shown(result)).toBe("ok"));
    rerender({ w: "b" });
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ markdown: "B1" }),
    );
    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.refresh();
    });
    expect(outcome).toBe("ok");
    expect(result.current.state).toMatchObject({ markdown: "B2" });
    rerender({ w: "a" });
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ markdown: "A2" }),
    );
  });

  it("fails the refresh when the new request fails", async () => {
    serve(
      "a",
      () => scenario("A"),
      () => json({ error: { code: "internalError", params: {} } }, 500),
    );
    const { result } = mount("a");
    await waitFor(() => expect(shown(result)).toBe("ok"));
    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.refresh();
    });
    expect(outcome).toBe("failed");
    expect(shown(result)).toBe("error");
  });

  it("has nothing to refresh on All worlds", async () => {
    const { result } = mount("");
    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.refresh();
    });
    expect(outcome).toBe("ok");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
