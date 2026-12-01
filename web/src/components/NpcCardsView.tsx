import type { NpcRecord } from "@dm-display/shared";
import { matchesNpcQuery } from "../utils/npcSearch";
import type { RuleLookup } from "../utils/ruleLookup";
import { NpcCard } from "./NpcCard";

export type NpcCardsViewProps = {
  npcs: NpcRecord[];
  showWorld: boolean;
  ruleLookup?: RuleLookup;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onPortraitClick?: (src: string) => void;
  onAddToCombat?: (npc: NpcRecord, count: number) => void;
};

const INPUT_CLS =
  "w-full max-w-md rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none";
const BTN_CLS =
  "rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700";
const EMPTY_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400";

export function NpcCardsView({
  npcs,
  showWorld,
  ruleLookup,
  searchQuery = "",
  onSearchChange,
  onPortraitClick,
  onAddToCombat,
}: NpcCardsViewProps) {
  const trimmed = searchQuery.trim();
  const filtered = npcs.filter((npc) =>
    matchesNpcQuery(npc, searchQuery, ruleLookup),
  );
  const count = trimmed ? `${filtered.length} of ${npcs.length}` : npcs.length;
  const clearBtn = (label: string) => (
    <button
      type="button"
      onClick={() => onSearchChange?.("")}
      className={BTN_CLS}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <input
          type="search"
          aria-label="Search NPCs"
          placeholder="Search by name, type, skill, talent, ability, or weapon…"
          value={searchQuery}
          onChange={(e) => onSearchChange?.(e.target.value)}
          className={INPUT_CLS}
        />
        {searchQuery && clearBtn("Clear")}
      </div>
      <p className="text-sm text-slate-300">{count} NPCs</p>
      {npcs.length === 0 ? (
        <p className={EMPTY_CLS}>No NPCs found in this world.</p>
      ) : filtered.length === 0 ? (
        <div className={`${EMPTY_CLS} space-y-2`}>
          <p>{`No NPCs match "${trimmed}".`}</p>
          {clearBtn("Clear search")}
        </div>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {filtered.map((npc) => (
            <NpcCard
              key={npc.id}
              npc={npc}
              showWorld={showWorld}
              ruleLookup={ruleLookup}
              onPortraitClick={onPortraitClick}
              onAddToCombat={onAddToCombat}
            />
          ))}
        </div>
      )}
    </div>
  );
}
