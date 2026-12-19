import { act, renderHook, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CATALOGS } from "../i18n/catalog";
import { fakeApi } from "../test/fakeApi";
import { useGameData, type Refresh } from "./useGameData";

const ENDPOINTS = [
  "/api/worlds",
  "/api/rules",
  "/api/talents",
  "/api/npcs",
  "/api/music",
  "/api/translations",
  "/api/skills",
  "/api/illustrations",
];

describe("useGameData", () => {
  let api: ReturnType<typeof fakeApi>;
  beforeEach(() => {
    api = fakeApi();
  });
  const mount = () =>
    renderHook(() => useGameData(CATALOGS.fr, api.fetch), {
      wrapper: StrictMode,
    });
  const mountLoaded = async () => {
    const hook = mount();
    await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
    return hook;
  };

  it("loads every game-data endpoint on mount", async () => {
    api.serve("/api/worlds", {
      worlds: [{ name: "faerun", hasScenario: true }],
      warnings: [],
    });
    const { result } = await mountLoaded();
    expect(new Set(api.calls)).toEqual(new Set(ENDPOINTS));
    expect(result.current.worlds.worlds).toEqual([
      { name: "faerun", hasScenario: true },
    ]);
  });

  it("stays loading until the last load ends, Translations included", async () => {
    const release = api.hold("/api/translations");
    const { result } = mount();
    await waitFor(() => expect(result.current.worlds.isLoading).toBe(false));
    expect(result.current.isLoading).toBe(true);
    release();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
  });

  it("gathers the warnings of every resource that has some", async () => {
    const warning = (path: string) => ({
      path,
      code: "invalidJson",
      params: {},
    });
    api.serve("/api/worlds", { worlds: [], warnings: [warning("worlds")] });
    api.serve("/api/npcs", { npcs: [], warnings: [warning("npcs.json")] });
    api.serve("/api/music", { tracks: [], warnings: [warning("music.json")] });
    const { result } = await mountLoaded();
    expect(result.current.warnings.map((w) => w.path).toSorted()).toEqual([
      "music.json",
      "npcs.json",
      "worlds",
    ]);
  });

  it("words each resource's error in the given Language", async () => {
    api.fail("/api/npcs", "dataDirUnreadable");
    api.unreachable("/api/music");
    const fr = await mountLoaded();
    expect(fr.result.current.errors.npcs).toBe(
      "Le dossier DATA_DIR est illisible",
    );
    expect(fr.result.current.errors.rules).toBeNull();
    const en = renderHook(() => useGameData(CATALOGS.en, api.fetch));
    await waitFor(() => expect(en.result.current.isLoading).toBe(false));
    expect(en.result.current.errors.npcs).toBe(
      "The DATA_DIR folder cannot be read",
    );
    expect(en.result.current.errors.music).toBe("Server unreachable");
  });

  it("hides the other load errors while the Worlds fail, except the music bar's", async () => {
    for (const url of ENDPOINTS) api.fail(url, "dataDirUnreadable");
    const { result } = await mountLoaded();
    expect(result.current.worlds.error?.code).toBe("dataDirUnreadable");
    expect(result.current.errors).toEqual({
      rules: null,
      talents: null,
      npcs: null,
      illustrations: null,
      translations: null,
      music: "Le dossier DATA_DIR est illisible",
    });
  });

  it("resolves References against the loaded Rules, Skills and talents", async () => {
    const entry = { id: "staggered", name: "Staggered", description: "-" };
    api.serve("/api/rules", {
      states: [entry],
      qualities: [],
      criticalInjuries: [],
      warnings: [],
    });
    api.serve("/api/skills", {
      skills: [{ id: "melee", name: "Melee", characteristic: "brawn" }],
      warnings: [],
    });
    api.serve("/api/talents", {
      talents: [
        {
          id: "grit",
          tier: 1,
          activation: "passive",
          ranked: true,
          name: "Grit",
          description: "-",
          isCustom: false,
        },
      ],
      warnings: [],
    });
    const { result } = await mountLoaded();
    const lookup = result.current.ruleLookup;
    expect(lookup.get("states", "staggered")?.entry).toEqual(entry);
    expect(lookup.getSkill("melee")?.name).toBe("Melee");
    expect(lookup.getTalent("grit")?.name).toBe("Grit");
    expect(lookup.resolve("states", "nope").kind).not.toBe("rule");
  });

  describe("refreshAll", () => {
    const refresh = async (
      hook: Awaited<ReturnType<typeof mountLoaded>>,
      ...extra: Refresh[]
    ) => {
      let message: string | null = null;
      await act(async () => {
        message = await hook.result.current.refreshAll(...extra);
      });
      return message;
    };

    it("reloads every endpoint and the extra loads, then says the data reloaded", async () => {
      const hook = await mountLoaded();
      api.calls.length = 0;
      api.serve("/api/npcs", {
        npcs: [],
        warnings: [{ path: "a", code: "x", params: {} }],
      });
      const scenario = vi.fn<Refresh>(async () => "ok");
      expect(await refresh(hook, scenario)).toBe("Données rechargées");
      expect(api.calls.toSorted()).toEqual(ENDPOINTS.toSorted());
      expect(scenario).toHaveBeenCalledOnce();
      expect(hook.result.current.warnings).toHaveLength(1);
    });

    it("says the reload failed when one endpoint fails", async () => {
      const hook = await mountLoaded();
      api.fail("/api/translations", "dataDirUnreadable");
      expect(await refresh(hook)).toBe("Échec du rechargement");
    });

    it("says the reload failed when an extra load fails", async () => {
      const hook = await mountLoaded();
      expect(await refresh(hook, async () => "failed")).toBe(
        "Échec du rechargement",
      );
    });

    it("says nothing for a refresh that a newer one superseded", async () => {
      const hook = await mountLoaded();
      const release = api.hold("/api/npcs");
      let first!: Promise<string | null>;
      let second!: Promise<string | null>;
      act(() => {
        first = hook.result.current.refreshAll();
      });
      act(() => {
        second = hook.result.current.refreshAll();
      });
      release();
      await act(async () => {
        expect(await first).toBeNull();
        expect(await second).toBe("Données rechargées");
      });
    });
  });
});
