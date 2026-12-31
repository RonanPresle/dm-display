import { adversaryTypeSchema, type NpcRecord } from "@dm-display/shared";
import { memo, useCallback, useState } from "react";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useNpcAddToCombat } from "../hooks/useNpcAddToCombat";
import { useOverlay } from "../hooks/useOverlay";
import { useCatalog } from "../i18n/useCatalog";
import {
  filterNpcs,
  isNpcFiltered,
  type NpcFilters,
} from "../utils/npcFilters";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { NpcCard } from "./NpcCard";
import { NpcSheetPanel } from "./NpcSheetPanel";
import { Button } from "./ui/Button";
import { SegmentedControl } from "./ui/SegmentedControl";
import { FilterBar, ListEmpty } from "./ui/FilterBar";

export type NpcCardsViewProps = {
  npcs: NpcRecord[];
  showWorld: boolean;
  ruleLookup?: RuleLookup;
  filters: NpcFilters;
  onFiltersChange: (filters: NpcFilters) => void;
  /** Resets the Filter bar to its default. */
  onClearFilters: () => void;
  onSelect: (npc: NpcRecord) => void;
  /** The NPC whose sheet the right panel shows, even when the filters hide its card. */
  selectedNpc: NpcRecord | undefined;
  onPortraitClick?: (src: string) => void;
  onAddToCombat?: (npc: NpcRecord, count: number) => void;
  /** Opens a blank create editor. */
  onNew: () => void;
  onEdit: (npc: NpcRecord) => void;
  onDuplicate: (npc: NpcRecord) => void;
};

/** Where grid and panel fit side by side; below it the sheet is a drawer. */
const WIDE_QUERY = "(min-width: 64rem)";
const PANEL = "min-w-0 rounded-md border border-divider p-3";
const DRAWER =
  "fixed inset-y-0 right-0 z-40 w-[min(28rem,100vw)] overflow-y-auto border-l border-divider bg-bg p-3 shadow-(--shadow-lg)";

const TYPE_VALUES = ["all", ...adversaryTypeSchema.options] as const;

export const NpcCardsView = memo(function NpcCardsView({
  npcs,
  showWorld,
  ruleLookup = EMPTY_RULE_LOOKUP,
  filters,
  onFiltersChange,
  onClearFilters,
  onSelect,
  selectedNpc,
  onPortraitClick,
  onAddToCombat,
  onNew,
  onEdit,
  onDuplicate,
}: NpcCardsViewProps) {
  const { tx } = useCatalog();
  const addControlFor = useNpcAddToCombat(onAddToCombat);
  const wide = useMediaQuery(WIDE_QUERY, true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerShown = !wide && drawerOpen;
  useOverlay(drawerShown, () => setDrawerOpen(false));
  const select = useCallback(
    (npc: NpcRecord) => {
      setDrawerOpen(true);
      onSelect(npc);
    },
    [onSelect],
  );
  const filtered = filterNpcs(npcs, filters, ruleLookup);
  const isFiltered = isNpcFiltered(filters);
  const count = isFiltered
    ? tx.npcs.countOf(filtered.length, npcs.length)
    : tx.npcs.count(npcs.length);

  const panel = (
    <NpcSheetPanel
      npc={selectedNpc}
      ruleLookup={ruleLookup}
      onPortraitClick={onPortraitClick}
      addControl={selectedNpc && addControlFor?.(selectedNpc)}
      onEdit={onEdit}
      onDuplicate={onDuplicate}
    />
  );
  const list =
    npcs.length === 0 ? (
      <ListEmpty message={tx.npcs.emptyWorld} />
    ) : filtered.length === 0 ? (
      <ListEmpty message={tx.npcs.noMatch} onClear={onClearFilters} />
    ) : (
      // 330px minimum: 4 columns fit beside the 24rem sheet panel at 1920px.
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(330px,100%),1fr))] items-start gap-4">
        {filtered.map((npc) => (
          <NpcCard
            key={npc.id}
            npc={npc}
            showWorld={showWorld}
            selected={npc.id === selectedNpc?.id}
            onSelect={select}
            onPortraitClick={onPortraitClick}
            addControl={addControlFor?.(npc)}
          />
        ))}
      </div>
    );
  return (
    <div className="space-y-4">
      <FilterBar
        title={tx.pages.npcs}
        search={{
          name: "npcs",
          label: tx.npcs.search,
          placeholder: tx.npcs.searchPlaceholder,
          value: filters.query,
          onChange: (query) => onFiltersChange({ ...filters, query }),
        }}
        controls={
          <SegmentedControl
            label={tx.npcs.typeFilter.label}
            value={filters.type}
            options={TYPE_VALUES.map((value) => ({
              value,
              label: tx.npcs.typeFilter[value],
            }))}
            onChange={(type) => onFiltersChange({ ...filters, type })}
          />
        }
        filtered={isFiltered}
        onClear={onClearFilters}
        count={count}
        action={
          <Button variant="primary" className="h-[34px]" onClick={onNew}>
            {tx.npcEditor.newNpc}
          </Button>
        }
      />
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">{list}</div>
        {wide ? (
          <aside aria-label={tx.npcs.sheet} className={`${PANEL} w-96`}>
            {panel}
          </aside>
        ) : (
          drawerShown && (
            <aside aria-label={tx.npcs.sheet} className={DRAWER}>
              {panel}
            </aside>
          )
        )}
      </div>
    </div>
  );
});
