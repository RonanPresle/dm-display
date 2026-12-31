import { countEntryUsage } from "@dm-display/shared";
import { useEffect, useState } from "react";
import { loadErrorText, type LoadError } from "../i18n/catalog";
import { npcId } from "../api/client";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch } from "../utils/apiResponse";
import { loadScenarios } from "../utils/usageSources";
import { FieldError } from "./EditorPanel";

/** How many times the NPC's World's Scenario cites it, once known. */
type Citations = { count: number } | { error: LoadError } | null;

const NO_DATA = {
  npcs: [],
  combatants: [],
  talents: [],
  states: [],
  qualities: [],
  skills: [],
};

function useCitations(world: string, stem: string, fetchFn: Fetch): Citations {
  const [citations, setCitations] = useState<Citations>(null);
  useEffect(() => {
    const ac = new AbortController();
    const load = async () => {
      const loaded = await loadScenarios([world], fetchFn, ac.signal);
      if (ac.signal.aborted) return;
      if (!loaded.ok) return setCitations({ error: loaded.error });
      const npc = {
        id: npcId({ world, stem }),
        world,
        filename: `${stem}.json`,
      };
      const { links } = countEntryUsage(
        { type: "npcs", npc },
        { ...NO_DATA, scenarios: loaded.scenarios },
      );
      setCitations({ count: links.scenarios });
    };
    void load();
    return () => ac.abort();
  }, [world, stem, fetchFn]);
  return citations;
}

type NpcMoveNoteProps = {
  /** The file the NPC leaves. */
  from: { world: string; stem: string };
  to: string;
  fetchFn: Fetch;
};

/** What saving a changed World does, said before it is saved (canvas). */
export function NpcMoveNote({ from, to, fetchFn }: NpcMoveNoteProps) {
  const { tx } = useCatalog();
  const citations = useCitations(from.world, from.stem, fetchFn);
  const count = citations && "count" in citations ? citations.count : 0;
  return (
    <>
      <p className="-mt-1 text-xs text-accent-800">
        {tx.npcEditor.moved(to, from.world, count)}
      </p>
      {citations && "error" in citations && (
        <FieldError message={loadErrorText(tx, citations.error)} />
      )}
    </>
  );
}
