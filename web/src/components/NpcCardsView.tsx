import { adversaryTypeSchema, type NpcRecord } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";
import {
  filterNpcs,
  isNpcFiltered,
  type NpcFilters,
} from "../utils/npcFilters";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import { NpcCard } from "./NpcCard";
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
  onPortraitClick?: (src: string) => void;
  onAddToCombat?: (npc: NpcRecord, count: number) => void;
};

const TYPE_VALUES = ["all", ...adversaryTypeSchema.options] as const;

export function NpcCardsView({
  npcs,
  showWorld,
  ruleLookup = EMPTY_RULE_LOOKUP,
  filters,
  onFiltersChange,
  onClearFilters,
  onPortraitClick,
  onAddToCombat,
}: NpcCardsViewProps) {
  const { tx } = useCatalog();
  const filtered = filterNpcs(npcs, filters, ruleLookup);
  const isFiltered = isNpcFiltered(filters);
  const count = isFiltered
    ? tx.npcs.countOf(filtered.length, npcs.length)
    : tx.npcs.count(npcs.length);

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
      />
      {npcs.length === 0 ? (
        <ListEmpty message={tx.npcs.emptyWorld} />
      ) : filtered.length === 0 ? (
        <ListEmpty message={tx.npcs.noMatch} onClear={onClearFilters} />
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
