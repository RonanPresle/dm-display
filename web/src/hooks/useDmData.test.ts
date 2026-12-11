import {
  npcSchema,
  type ApiDataResponse,
  type NpcRecord,
  type SharedRules,
  type TalentRecord,
} from "@dm-display/shared";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDmData } from "./useDmData";

const json = (body: unknown, status = 200) => Response.json(body, { status });

const makeRules = (id: string, name: string): SharedRules => ({
  qualities: {
    type: "qualities",
    label: "Qualities",
    entries: [{ id, name, description: `${name} effect.` }],
  },
});

const makeTalent = (id: string, name: string): TalentRecord => ({
  id,
  tier: 1,
  activation: "passive",
  ranked: true,
  isCustom: false,
  en: { name, description: `${name} effect.` },
});

const npc = (name: string): NpcRecord => ({
  ...npcSchema.parse({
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
  }),
  id: name,
  world: "w",
  filename: `${name}.json`,
});

const payload = (
  name: string,
  warn?: string,
  rules: SharedRules = {},
  talents: TalentRecord[] = [],
): ApiDataResponse => ({
  worlds: [{ name: "w", hasScenario: Boolean(warn) }],
  npcs: [npc(name)],
  rules,
  talents,
  warnings: warn ? [{ path: "w/npcs/b.json", code: warn, params: {} }] : [],
});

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

describe("useDmData", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => vi.stubGlobal("fetch", fetchMock.mockReset()));
  afterEach(() => vi.unstubAllGlobals());

  const renderLoaded = async () => {
    const hook = renderHook(() => useDmData());
    await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
    return hook;
  };

  it("loads worlds, npcs, and warnings on mount", async () => {
    const d = payload("Stormtrooper", "Invalid JSON");
    fetchMock.mockResolvedValueOnce(json(d));
    const { result } = await renderLoaded();
    const init = expect.objectContaining({ cache: "no-store" });
    expect(fetchMock).toHaveBeenCalledWith("/api/data", init);
    expect(result.current).toMatchObject({ ...d, error: null });
  });

  it("translates a coded error body through the catalog", async () => {
    const error = { code: "dataDirUnreadable", params: {} };
    fetchMock.mockResolvedValueOnce(json({ error }, 503));
    const { result } = await renderLoaded();
    expect(result.current.error).toBe("Le dossier DATA_DIR est illisible");
  });

  it("falls back to HTTP status when error response is not JSON", async () => {
    fetchMock.mockResolvedValueOnce(new Response("boom", { status: 500 }));
    const { result } = await renderLoaded();
    expect(result.current.error).toBe("Failed to load data (HTTP 500)");
  });

  it("surfaces network failure without crashing", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const { result } = await renderLoaded();
    expect(result.current.error).toBe("Failed to fetch");
  });

  it("re-fetches on refresh while keeping prior data during load", async () => {
    const [first, second] = [payload("Scout"), payload("Vader", "Bad field")];
    const next = deferred();
    fetchMock.mockResolvedValueOnce(json(first));
    fetchMock.mockReturnValueOnce(next.promise);
    const { result: r } = await renderLoaded();
    const pending = startRefresh(r.current.refresh);
    expect(r.current.isLoading).toBe(true);
    expect(r.current.npcs).toEqual(first.npcs);
    await act(async () => {
      next.resolve(json(second));
      await pending;
    });
    expect(r.current).toMatchObject({ ...second, isLoading: false });
  });

  it("clears previous error when refresh succeeds", async () => {
    const d = payload("Boba");
    fetchMock.mockResolvedValueOnce(
      json({ error: { code: "internalError", params: {} } }, 500),
    );
    fetchMock.mockResolvedValueOnce(json(d));
    const { result: r } = await renderLoaded();
    expect(r.current.error).toBe("Erreur interne du serveur");
    expect(await act(() => r.current.refresh())).toBe("ok");
    expect(r.current).toMatchObject({ ...d, error: null, isLoading: false });
  });

  it("aborts earlier request and ignores stale response on overlapping refresh", async () => {
    const [first, second, fresh] = [deferred(), deferred(), payload("Maul")];
    fetchMock.mockReturnValueOnce(first.promise);
    fetchMock.mockReturnValueOnce(second.promise);
    const { result: r } = renderHook(() => useDmData());
    const signal1 = fetchMock.mock.calls[0]?.[1]?.signal;
    const r2 = startRefresh(r.current.refresh);
    expect(signal1?.aborted).toBe(true);
    await act(async () => {
      second.resolve(json(fresh));
      await r2;
    });
    await act(async () => first.resolve(json(payload("Stale"))));
    expect(r.current.npcs).toEqual(fresh.npcs);
  });

  it("aborts in-flight request on unmount", () => {
    const pending = deferred();
    fetchMock.mockReturnValueOnce(pending.promise);
    const { unmount } = renderHook(() => useDmData());
    const signal = fetchMock.mock.calls[0]?.[1]?.signal;
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
    pending.resolve(json(payload("Late")));
  });

  it("hydrates rules and exposes ruleLookup on mount", async () => {
    const rules = makeRules("pierce", "Pierce");
    fetchMock.mockResolvedValueOnce(json(payload("Trooper", undefined, rules)));
    const { result } = await renderLoaded();
    expect(result.current.rules).toEqual(rules);
    expect(result.current.ruleLookup.get("QUALITIES", "PIERCE")).toEqual({
      type: "qualities",
      typeLabel: "Qualities",
      entry: rules.qualities!.entries[0],
    });
    expect(
      result.current.ruleLookup.get("qualities", "missing"),
    ).toBeUndefined();
  });

  it("reports an error and keeps prior data when /api/data is malformed", async () => {
    const d = payload("Scout");
    fetchMock.mockResolvedValueOnce(json(d));
    fetchMock.mockResolvedValueOnce(
      json({ worlds: [], npcs: [], warnings: [] }),
    );
    const { result } = await renderLoaded();
    await act(async () => result.current.refresh());
    expect(result.current.error).toBe("Invalid data received from the server");
    expect(result.current.npcs).toEqual(d.npcs);
  });

  it("memoizes ruleLookup until refresh loads updated rules", async () => {
    const firstRules = makeRules("pierce", "Pierce");
    const nextRules = makeRules("accurate", "Accurate");
    const next = deferred();
    fetchMock.mockResolvedValueOnce(
      json(payload("Scout", undefined, firstRules)),
    );
    fetchMock.mockReturnValueOnce(next.promise);
    const { result: r, rerender } = await renderLoaded();
    const initialLookup = r.current.ruleLookup;
    rerender();
    expect(r.current.ruleLookup).toBe(initialLookup);
    const pending = startRefresh(r.current.refresh);
    expect(r.current.ruleLookup).toBe(initialLookup);
    await act(async () => {
      next.resolve(json(payload("Scout", undefined, nextRules)));
      await pending;
    });
    expect(r.current.rules).toEqual(nextRules);
    expect(r.current.ruleLookup).not.toBe(initialLookup);
    expect(r.current.ruleLookup.get("qualities", "accurate")).toEqual({
      type: "qualities",
      typeLabel: "Qualities",
      entry: nextRules.qualities!.entries[0],
    });
    expect(r.current.ruleLookup.get("qualities", "pierce")).toBeUndefined();
  });

  it("hydrates talents and exposes case-insensitive talentLookup on mount", async () => {
    const grit = makeTalent("grit", "Grit");
    fetchMock.mockResolvedValueOnce(
      json(payload("Trooper", undefined, {}, [grit])),
    );
    const { result } = await renderLoaded();
    expect(result.current.talents).toEqual([grit]);
    expect(result.current.talentLookup.get("  GRIT ")).toEqual(grit);
    expect(result.current.talentLookup.get("missing")).toBeUndefined();
  });

  it("memoizes talentLookup until refresh loads updated talents", async () => {
    const grit = makeTalent("grit", "Grit");
    const dodge = makeTalent("dodge", "Dodge");
    const editedGrit = makeTalent("grit", "Grit (Revised)");
    const toughened = makeTalent("toughened", "Toughened");
    const next = deferred();
    fetchMock.mockResolvedValueOnce(
      json(payload("Scout", undefined, {}, [grit, dodge])),
    );
    fetchMock.mockReturnValueOnce(next.promise);
    const { result: r, rerender } = await renderLoaded();
    const initialLookup = r.current.talentLookup;
    rerender();
    expect(r.current.talentLookup).toBe(initialLookup);
    const pending = startRefresh(r.current.refresh);
    expect(r.current.talentLookup).toBe(initialLookup);
    await act(async () => {
      next.resolve(
        json(payload("Scout", undefined, {}, [editedGrit, toughened])),
      );
      await pending;
    });
    expect(r.current.talents).toEqual([editedGrit, toughened]);
    expect(r.current.talentLookup).not.toBe(initialLookup);
    expect(r.current.talentLookup.get("grit")).toEqual(editedGrit);
    expect(r.current.talentLookup.get("toughened")).toEqual(toughened);
    expect(r.current.talentLookup.get("dodge")).toBeUndefined();
  });
});
