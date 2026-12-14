import { talentActivationSchema, type TalentRecord } from "@dm-display/shared";
import type { Catalog } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { RuleLookup } from "../utils/ruleLookup";
import { sortTalents } from "../utils/talentDisplay";
import * as tf from "../utils/talentFilter";
import { TalentCard } from "./TalentCard";
import { Button } from "./ui/Button";
import { FilterBar } from "./ui/FilterBar";
import { Select, type SelectOption } from "./ui/Select";
import { StableText } from "./ui/StableText";

export type TalentsViewProps = {
  talents: TalentRecord[];
  ruleLookup?: RuleLookup;
  filters: tf.TalentFilters;
  onFiltersChange: (filters: tf.TalentFilters) => void;
  /** Resets the Filter bar to its default. */
  onClearFilters: () => void;
};

const TIERS = [1, 2, 3, 4, 5];
const ACTIVATIONS = talentActivationSchema.options;

/** The filter selects' options in the screen Language. */
const filterOptions = ({ talents: t, activations }: Catalog) => {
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
      o("custom", t.custom),
    ],
  };
};
const EMPTY_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400";
const SELECT_CLS = "min-h-[34px]! py-[5px]! text-[13px]!";

export function TalentsView({
  talents,
  ruleLookup,
  filters,
  onFiltersChange,
  onClearFilters,
}: TalentsViewProps) {
  const { tx, language } = useCatalog();
  const opts = filterOptions(tx);
  const sorted = sortTalents(talents, language);
  const visible = sorted.filter((t) => tf.matchesTalentFilters(t, filters));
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
      />
      {sorted.length === 0 ? (
        <p className={EMPTY_CLS}>{tx.talents.empty}</p>
      ) : visible.length === 0 ? (
        <div className={`${EMPTY_CLS} flex items-center gap-3`}>
          <p>{tx.talents.noMatch}</p>
          <Button variant="ghost" onClick={onClearFilters}>
            <StableText text={(c) => c.filterBar.clear} />
          </Button>
        </div>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {visible.map((t) => (
            <TalentCard key={t.id} talent={t} ruleLookup={ruleLookup} />
          ))}
        </div>
      )}
    </div>
  );
}
