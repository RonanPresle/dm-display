import { talentActivationSchema, type TalentRecord } from "@dm-display/shared";
import { memo, useMemo } from "react";
import type { Catalog } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { RuleLookup } from "../utils/ruleLookup";
import { sortTalents } from "../utils/talentDisplay";
import * as tf from "../utils/talentFilter";
import { highlightFirst } from "../utils/highlightFirst";
import { TalentCard } from "./TalentCard";
import { Button } from "./ui/Button";
import { FilterBar, ListEmpty } from "./ui/FilterBar";
import { Select, type SelectOption } from "./ui/Select";

export type TalentsViewProps = {
  talents: TalentRecord[];
  ruleLookup?: RuleLookup;
  filters: tf.TalentFilters;
  onFiltersChange: (filters: tf.TalentFilters) => void;
  /** Resets the Filter bar to its default. */
  onClearFilters: () => void;
  /** The talent a go-to link targets: first, with the accent highlight. */
  highlightedId: string | null;
  /** Opens a Custom talent's editor. */
  onEdit: (id: string) => void;
  /** Opens a blank create editor. */
  onNew: () => void;
  /** Opens a create editor prefilled from a talent. */
  onDuplicate: (talent: TalentRecord) => void;
};

const TIERS = [1, 2, 3, 4, 5];
const ACTIVATIONS = talentActivationSchema.options;

/** The filter selects' options in the screen Language. */
const filterOptions = ({ talents: t, activations, custom }: Catalog) => {
  const o = (value: string, label: string): SelectOption => ({ value, label });
  return {
    tier: [o("", t.allTiers), ...TIERS.map((n) => o(`${n}`, t.tierN(n)))],
    activation: [
      o("", t.allActivations),
      ...ACTIVATIONS.map((a) => o(a, activations[a])),
    ],
    ranked: [
      o("all", t.rankedAll),
      o("ranked", t.ranked),
      o("unranked", t.notRanked),
    ],
    origin: [
      o("all", t.allOrigins),
      o("official", t.official),
      o("custom", custom),
    ],
  };
};
const SELECT_CLS = "min-h-[34px]! py-[5px]! text-[13px]!";

export const TalentsView = memo(function TalentsView({
  talents,
  ruleLookup,
  filters,
  onFiltersChange,
  onClearFilters,
  highlightedId,
  onEdit,
  onNew,
  onDuplicate,
}: TalentsViewProps) {
  const { tx, language } = useCatalog();
  const opts = filterOptions(tx);
  const sorted = useMemo(
    () => sortTalents(talents, language),
    [talents, language],
  );
  const visible = highlightFirst(
    sorted.filter((t) => tf.matchesTalentFilters(t, filters)),
    (t) => t.id,
    highlightedId,
  );
  const isFiltered = tf.isTalentFiltered(filters);
  const set = (x: Partial<tf.TalentFilters>) =>
    onFiltersChange({ ...filters, ...x });
  const select = (
    label: string,
    value: string,
    options: SelectOption[],
    onChange: (v: string) => void,
  ) => (
    <Select
      label={label}
      hideLabel
      value={value}
      options={options}
      onChange={onChange}
      className={SELECT_CLS}
    />
  );
  const count = isFiltered
    ? tx.talents.countOf(visible.length, sorted.length)
    : tx.talents.count(sorted.length);

  return (
    <div className="space-y-4">
      <FilterBar
        title={tx.pages.talents}
        search={{
          name: "talents",
          label: tx.talents.search,
          placeholder: tx.talents.searchPlaceholder,
          value: filters.query,
          onChange: (query) => set({ query }),
        }}
        controls={
          <>
            {select(tx.talents.tier, `${filters.tier ?? ""}`, opts.tier, (v) =>
              set({ tier: v ? Number(v) : null }),
            )}
            {select(
              tx.talents.activation,
              filters.activation ?? "",
              opts.activation,
              (v) =>
                set({
                  activation: talentActivationSchema.safeParse(v).data ?? null,
                }),
            )}
            {select(tx.talents.ranked, filters.ranked, opts.ranked, (v) =>
              set({ ranked: tf.parseRankedFilter(v) }),
            )}
            {select(tx.talents.origin, filters.origin, opts.origin, (v) =>
              set({ origin: tf.parseOriginFilter(v) }),
            )}
          </>
        }
        filtered={isFiltered}
        onClear={onClearFilters}
        count={count}
        action={
          <Button variant="primary" className="h-[34px]" onClick={onNew}>
            {tx.talentEditor.newTalent}
          </Button>
        }
      />
      {sorted.length === 0 ? (
        <ListEmpty message={tx.talents.empty} />
      ) : visible.length === 0 ? (
        <ListEmpty message={tx.talents.noMatch} onClear={onClearFilters} />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(380px,100%),1fr))] items-start gap-4">
          {visible.map((t) => (
            <TalentCard
              key={t.id}
              talent={t}
              ruleLookup={ruleLookup}
              highlighted={t.id === highlightedId}
              onEdit={onEdit}
              onDuplicate={onDuplicate}
            />
          ))}
        </div>
      )}
    </div>
  );
});
