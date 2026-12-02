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
const CLEAR_CLS =
  "rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700";

export function TalentsView(p: TalentsViewProps) {
  const [filters, setFilters] = useState<TalentFilters>(DEFAULT_TALENT_FILTERS);
  const sorted = sortTalents(p.talents, p.language);
  const visible = sorted.filter((t) => matchesTalentFilters(t, filters));
  const active = hasActiveTalentFilters(filters);
  const reset = () => setFilters(DEFAULT_TALENT_FILTERS);
  const set = (patch: Partial<TalentFilters>) =>
    setFilters((prev) => ({ ...prev, ...patch }));
  const selects: [string, string, readonly Option[], (v: string) => void][] = [
    [
      "Filter by tier",
      filters.tier ? String(filters.tier) : "",
      TIER_OPTS,
      (v) => set({ tier: v ? Number(v) : null }),
    ],
    [
      "Filter by activation",
      filters.activation ?? "",
      ACT_OPTS,
      (v) => set({ activation: (v || null) as TalentActivation | null }),
    ],
    [
      "Filter by ranked",
      filters.ranked,
      RANKED_OPTS,
      (v) => set({ ranked: v as RankedFilter }),
    ],
  ];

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
          onChange={(e) => set({ query: e.target.value })}
          className={`${FIELD_CLS} w-full max-w-xs`}
        />
        {selects.map(([label, value, opts, onChange]) => (
          <select
            key={label}
            aria-label={label}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={FIELD_CLS}
          >
            {opts.map(([v, text]) => (
              <option key={v} value={v}>
                {text}
              </option>
            ))}
          </select>
        ))}
        {active && (
          <button type="button" onClick={reset} className={CLEAR_CLS}>
            Clear filters
          </button>
        )}
      </div>
      {sorted.length === 0 ? (
        <p className={EMPTY_CLS}>
          No talents found in DATA_DIR/talents. Add a .json file and click
          Refresh.
        </p>
      ) : (
        <>
          <p className="text-sm text-slate-300">
            {active
              ? `${visible.length} of ${sorted.length} talents`
              : `${sorted.length} talents`}
          </p>
          {visible.length === 0 ? (
            <div className={`${EMPTY_CLS} space-y-2`}>
              <p>No talents match the current filters.</p>
              <button type="button" onClick={reset} className={CLEAR_CLS}>
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid items-start gap-4 md:grid-cols-2">
              {visible.map((t) => (
                <TalentCard key={t.id} talent={t} globalLanguage={p.language} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
