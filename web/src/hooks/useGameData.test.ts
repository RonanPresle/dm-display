import { act, renderHook, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { CATALOGS } from "../i18n/catalog";
import { fakeApi } from "../test/fakeApi";
import { ALL_WORLDS } from "../utils/pages";
import { useGameData, type Written } from "./useGameData";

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
  const mount = (world = ALL_WORLDS) =>
    renderHook(() => useGameData(CATALOGS.fr, world, api.fetch), {
      wrapper: StrictMode,
    });
  const mountLoaded = async (world = ALL_WORLDS) => {
    const hook = mount(world);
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

  const SCENARIO_OF_ELDORIA = "/api/worlds/eldoria/scenario";
  const CITERS = ["/api/talents", "/api/npcs", "/api/translations"];
  it.each<[Written, string[]]>([
    // An NPC's rank warnings follow the talent's `ranked`.
    ["talents", ["/api/talents", "/api/npcs", "/api/translations"]],
    ["states", ["/api/rules", ...CITERS]],
    ["qualities", ["/api/rules", ...CITERS]],
    ["skills", ["/api/skills", ...CITERS]],
    ["npcs", ["/api/npcs", "/api/translations", SCENARIO_OF_ELDORIA]],
    [
      "illustrations",
      ["/api/illustrations", "/api/translations", SCENARIO_OF_ELDORIA],
    ],
    ["music", ["/api/music"]],
    ["scenario", [SCENARIO_OF_ELDORIA]],
  ])(
    "reloads what a write of %s makes stale, and no more",
    async (kind, urls) => {
      api.serve("/api/worlds", {
        worlds: [{ name: "eldoria", hasScenario: true }],
        warnings: [],
      });
      api.serve(SCENARIO_OF_ELDORIA, {
        scenario: { markdown: "" },
        warnings: [],
      });
      const { result } = await mountLoaded("eldoria");
      await waitFor(() =>
        expect(result.current.scenario.state.kind).toBe("ok"),
      );
      api.calls.length = 0;
      await act(() => result.current.refreshAfter(kind));
      expect(api.calls.toSorted()).toEqual(urls.toSorted());
    },
  );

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

  describe("the Scenario", () => {
    const SCENARIO = "/api/worlds/eldoria/scenario";
    const unknownNpc = {
      path: "worlds/eldoria/scenario.md",
      code: "unknownNpcReference",
      params: { ref: "npcs:ghost" },
    };
    const eldoria = (warnings: unknown[] = []) => {
      api.serve("/api/worlds", {
        worlds: [{ name: "eldoria", hasScenario: true }],
        warnings: [],
      });
      api.serve(SCENARIO, { scenario: { markdown: "# Siege" }, warnings });
    };

    it("loads the Scenario of the selected World once DATA_DIR has it", async () => {
      eldoria();
      const { result } = mount("eldoria");
      await waitFor(() =>
        expect(result.current.scenario.state.kind).toBe("ok"),
      );
      expect(result.current.activeWorld).toBe("eldoria");
      expect(api.calls).toContain(SCENARIO);
    });

    it("falls back to All worlds for a World DATA_DIR does not have", async () => {
      const { result } = await mountLoaded("atlantis");
      expect(result.current.activeWorld).toBe(ALL_WORLDS);
      expect(result.current.scenario.state.kind).toBe("pickWorld");
    });

    it("adds its unresolved References to the warnings", async () => {
      eldoria([unknownNpc]);
      api.serve("/api/npcs", {
        npcs: [],
        warnings: [{ path: "npcs.json", code: "invalidJson", params: {} }],
      });
      const { result } = mount("eldoria");
      await waitFor(() =>
        expect(result.current.scenario.state.kind).toBe("ok"),
      );
      expect(result.current.warnings.map((w) => w.path).toSorted()).toEqual([
        "npcs.json",
        "worlds/eldoria/scenario.md",
      ]);
    });

    it("reloads with the others on refreshAll", async () => {
      eldoria();
      const hook = mount("eldoria");
      await waitFor(() =>
        expect(hook.result.current.scenario.state.kind).toBe("ok"),
      );
      api.calls.length = 0;
      api.serve(SCENARIO, {
        scenario: { markdown: "# Siege" },
        warnings: [unknownNpc],
      });
      await act(async () => {
        await hook.result.current.refreshAll();
      });
      expect(api.calls).toContain(SCENARIO);
      expect(hook.result.current.warnings).toEqual([unknownNpc]);
    });

    it("says the reload failed when the Scenario fails", async () => {
      eldoria();
      const hook = mount("eldoria");
      await waitFor(() =>
        expect(hook.result.current.scenario.state.kind).toBe("ok"),
      );
      api.fail(SCENARIO, "dataDirUnreadable");
      let message: string | null = null;
      await act(async () => {
        message = await hook.result.current.refreshAll();
      });
      expect(message).toBe("Échec du rechargement");
    });
  });

  it("words each resource's error in the given Language", async () => {
    api.fail("/api/npcs", "dataDirUnreadable");
    api.unreachable("/api/music");
    const fr = await mountLoaded();
    expect(fr.result.current.errors.npcs).toBe(
      "Le dossier DATA_DIR est illisible",
    );
    expect(fr.result.current.errors.rules).toBeNull();
    const en = renderHook(() =>
      useGameData(CATALOGS.en, ALL_WORLDS, api.fetch),
    );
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
    const refresh = async (hook: Awaited<ReturnType<typeof mountLoaded>>) => {
      let message: string | null = null;
      await act(async () => {
        message = await hook.result.current.refreshAll();
      });
      return message;
    };

    it("reloads every endpoint, then says the data reloaded", async () => {
      const hook = await mountLoaded();
      api.calls.length = 0;
      api.serve("/api/npcs", {
        npcs: [],
        warnings: [{ path: "a", code: "x", params: {} }],
      });
      expect(await refresh(hook)).toBe("Données rechargées");
      expect(api.calls.toSorted()).toEqual(ENDPOINTS.toSorted());
      expect(hook.result.current.warnings).toHaveLength(1);
    });

    it("says the reload failed when one endpoint fails", async () => {
      const hook = await mountLoaded();
      api.fail("/api/translations", "dataDirUnreadable");
      expect(await refresh(hook)).toBe("Échec du rechargement");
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
