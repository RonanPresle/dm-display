import { describe, expect, it } from "vitest";
import { keepOnly, needsFetch, scenarioState } from "./scenarioCache";
import type { ScenarioCache, ScenarioEntry } from "./scenarioCache";

const ok: ScenarioEntry = { kind: "ok", markdown: "# A", warnings: [] };
const cache: ScenarioCache = { a: ok, b: { kind: "absent" } };

describe("scenarioState", () => {
  it("asks to pick a World for All worlds, even when cached", () => {
    expect(scenarioState({ "": ok }, "")).toEqual({ kind: "pickWorld" });
  });
  it("is loading until the World's entry arrives", () => {
    expect(scenarioState(cache, "c")).toEqual({ kind: "loading" });
    expect(scenarioState(cache, "a")).toBe(ok);
  });
});

describe("needsFetch", () => {
  it("fetches a selected World with no entry only", () => {
    expect(needsFetch(cache, "c")).toBe(true);
    expect(needsFetch(cache, "a")).toBe(false);
    expect(needsFetch(cache, "b")).toBe(false);
    expect(needsFetch(cache, "")).toBe(false);
  });
});

describe("keepOnly", () => {
  it("keeps the selected World's entry and drops the others", () => {
    expect(keepOnly(cache, "a")).toEqual({ a: ok });
  });
  it("empties the cache when the World has no entry", () => {
    expect(keepOnly(cache, "c")).toEqual({});
    expect(keepOnly(cache, "")).toEqual({});
  });
});
