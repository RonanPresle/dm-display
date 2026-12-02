import type { TalentActivation, TalentRecord } from "@dm-display/shared";
import { useState } from "react";
import {
  ACTIVATION_LABELS,
  sortTalents,
  type TalentLanguage,
} from "../utils/talentDisplay";
import {
  DEFAULT_TALENT_FILTERS,
  hasActiveTalentFilters,
  matchesTalentFilters,
  type RankedFilter,
  type TalentFilters,
} from "../utils/talentFilter";
import { TalentCard } from "./TalentCard";

export type TalentsViewProps = {
  talents: TalentRecord[];
  language: TalentLanguage;
  onLanguageChange: (lang: TalentLanguage) => void;
};

type Option = readonly [string, string];
const LANGS: readonly [TalentLanguage, string][] = [
  ["fr", "FR"],
  ["en", "EN"],
];
const TIER_OPTS: readonly Option[] = [
  ["", "All tiers"],
  ...([1, 2, 3, 4, 5] as const).map((t): Option => [String(t), `Tier ${t}`]),
];
const ACT_OPTS: readonly Option[] = [
  ["", "All activations"],
  ...(Object.entries(ACTIVATION_LABELS) as Option[]),
];
const RANKED_OPTS: readonly Option[] = [
  ["all", "All"],
  ["ranked", "Ranked"],
  ["unranked", "Unranked"],
];
const EMPTY_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400";
const BTN = "rounded-md px-3 py-1 text-sm font-medium";
const FIELD_CLS =
  "rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none";

function FilterSelect(p: {
  label: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
}) {
  return (
    <select
      aria-label={p.label}
      value={p.value}
      onChange={(e) => p.onChange(e.target.value)}
      className={FIELD_CLS}
    >
      {p.options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  );
}

export function TalentsView(p: TalentsViewProps) {
  const [filters, setFilters] = useState<TalentFilters>(DEFAULT_TALENT_FILTERS);
  const sorted = sortTalents(p.talents, p.language);
  const visible = sorted.filter((t) => matchesTalentFilters(t, filters));
  const active = hasActiveTalentFilters(filters);
  const count = active
    ? `${visible.length} of ${sorted.length} talents`
    : `${sorted.length} talents`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <fieldset
          aria-label="Talent language"
          className="inline-flex gap-1 rounded-lg bg-slate-900 p-1"
        >
          {LANGS.map(([code, label]) => (
            <button
              key={code}
              type="button"
              aria-pressed={p.language === code}
              onClick={() => p.onLanguageChange(code)}
              className={`${BTN} ${p.language === code ? "bg-slate-800 text-amber-300" : "text-slate-400 hover:text-slate-100"}`}
            >
              {label}
            </button>
          ))}
        </fieldset>
        <input
          type="search"
          aria-label="Search talents"
          placeholder="Search talents in FR or EN…"
          value={filters.query}
          onChange={(e) => setFilters({ ...filters, query: e.target.value })}
          className={`${FIELD_CLS} w-full max-w-xs`}
        />
        <FilterSelect
          label="Filter by tier"
          value={filters.tier ? String(filters.tier) : ""}
          options={TIER_OPTS}
          onChange={(v) =>
            setFilters({ ...filters, tier: v ? Number(v) : null })
          }
        />
        <FilterSelect
          label="Filter by activation"
          value={filters.activation ?? ""}
          options={ACT_OPTS}
          onChange={(v) =>
            setFilters({
              ...filters,
              activation: (v || null) as TalentActivation | null,
            })
          }
        />
        <FilterSelect
          label="Filter by ranked"
          value={filters.ranked}
          options={RANKED_OPTS}
          onChange={(v) =>
            setFilters({ ...filters, ranked: v as RankedFilter })
          }
        />
      </div>
      {sorted.length === 0 ? (
        <p className={EMPTY_CLS}>
          No talents found in DATA_DIR/talents. Add a .json file and click
          Refresh.
        </p>
      ) : (
        <>
          <p className="text-sm text-slate-300">{count}</p>
          <div className="grid items-start gap-4 md:grid-cols-2">
            {visible.map((t) => (
              <TalentCard key={t.id} talent={t} globalLanguage={p.language} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
