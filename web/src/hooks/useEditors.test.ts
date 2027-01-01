import type { Talent, TalentRecord } from "@dm-display/shared";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CombatAction } from "../utils/combat";
import { loadRuleChip } from "../utils/ruleChipPrefs";
import { DEFAULT_TALENT_FILTERS } from "../utils/talentFilter";
import { useNpcEditor } from "./useNpcEditor";
import { useRuleEditor } from "./useRuleEditor";
import { useTalentEditor } from "./useTalentEditor";

/** What the writes of an editor did around it, in order. */
let done: unknown[] = [];
const dispatch = (action: CombatAction) => void done.push(action);
const refresh = (kind?: string) => {
  done.push(kind ? `refresh ${kind}` : "refresh");
  return Promise.resolve();
};
beforeEach(() => {
  done = [];
});
afterEach(() => localStorage.clear());

describe("useNpcEditor", () => {
  const open = () => {
    const { result } = renderHook(() =>
      useNpcEditor("eldoria", ["eldoria"], dispatch, refresh),
    );
    act(() => result.current.select("eldoria/guard"));
    act(() => result.current.create());
    return result;
  };

  it("selects the NPC saved and closes", () => {
    const result = open();
    act(() => result.current.slot.onSaved("eldoria/mage"));
    expect(result.current.selectedId).toBe("eldoria/mage");
    expect(result.current.slot.target).toBeNull();
    expect(done).toEqual(["refresh"]);
  });

  it("moves the NPC's Combatants before reading the list again", () => {
    const result = open();
    act(() => result.current.slot.onMoved("eldoria/guard", "frostholm/guard"));
    expect(result.current.selectedId).toBe("frostholm/guard");
    expect(done).toEqual([
      { type: "moveNpc", from: "eldoria/guard", to: "frostholm/guard" },
      "refresh",
    ]);
  });

  it("drops the Combatants of an NPC deleted, and its selection only", () => {
    const result = open();
    act(() => result.current.slot.onDeleted("eldoria/mage"));
    expect(result.current.selectedId).toBe("eldoria/guard");
    act(() => result.current.slot.onDeleted("eldoria/guard"));
    expect(result.current.selectedId).toBeNull();
    expect(done).toContainEqual({ type: "removeNpc", npcId: "eldoria/guard" });
  });
});

describe("useRuleEditor", () => {
  const open = () => {
    const { result } = renderHook(() => useRuleEditor(dispatch, refresh));
    act(() =>
      result.current.open({ mode: "create", kind: "states", sourceId: null }),
    );
    return result;
  };

  it("shows the Rule saved in the drawer, now and on the next opening", () => {
    const result = open();
    const showSaved = vi.fn<() => void>();
    result.current.drawerRef.current = { showSaved };
    act(() => result.current.slot.onSaved("qualities", "keen"));
    expect(showSaved).toHaveBeenCalledWith({ type: "qualities", id: "keen" });
    expect(loadRuleChip()).toBe("qualities");
    expect(result.current.isOpen).toBe(false);
    expect(done).toEqual(["refresh qualities"]);
  });

  it("takes a deleted state off every Combatant, but no other Rule", () => {
    const result = open();
    act(() => result.current.slot.onDeleted("skills", "sail"));
    expect(done).toEqual(["refresh skills"]);
    act(() => result.current.slot.onDeleted("states", "soaked"));
    expect(done.slice(1)).toEqual([
      { type: "removeConditionEverywhere", condition: "soaked" },
      "refresh states",
    ]);
  });
});

describe("useTalentEditor", () => {
  const talent: Talent = {
    id: "parade",
    name: "Parade",
    tier: 2,
    activation: "passive",
    ranked: false,
    description: "T",
  };
  const source: TalentRecord = { ...talent, isCustom: false };
  const open = (tier: number) => {
    const { result } = renderHook(() => useTalentEditor(refresh));
    act(() =>
      result.current.changeFilters({ ...DEFAULT_TALENT_FILTERS, tier }),
    );
    act(() => result.current.duplicate(source));
    return result;
  };

  it("highlights the talent saved, filters kept when they show it", () => {
    const result = open(2);
    act(() => result.current.slot.onSaved(talent));
    expect(result.current.highlighted).toBe("parade");
    expect(result.current.filters.tier).toBe(2);
    expect(result.current.slot.target).toBeNull();
    expect(done).toEqual(["refresh"]);
  });

  it("drops the filters that would hide the talent saved", () => {
    const result = open(1);
    act(() => result.current.slot.onSaved(talent));
    expect(result.current.highlighted).toBe("parade");
    expect(result.current.filters).toEqual(DEFAULT_TALENT_FILTERS);
  });

  it("drops the highlight on any change of the Filter bar", () => {
    const result = open(2);
    act(() => result.current.focus({ id: "parade", name: "Parade" }));
    expect(result.current.filters.query).toBe("Parade");
    act(() => result.current.clearFilters());
    expect(result.current.highlighted).toBeNull();
  });
});
