import { talentActivationSchema, type TalentRecord } from "@dm-display/shared";
import { useState } from "react";
import type { RuleLookup } from "../utils/ruleLookup";
import {
  ACTIVATION_LABELS,
  sortTalents,
  type TalentLanguage,
} from "../utils/talentDisplay";
import * as tf from "../utils/talentFilter";
import { TalentCard } from "./TalentCard";

export type TalentsViewProps = {
  talents: TalentRecord[];
  language: TalentLanguage;
  onLanguageChange: (lang: TalentLanguage) => void;
  ruleLookup?: RuleLookup;
};

const LANGS: readonly [TalentLanguage, string][] = [
  ["fr", "FR"],
  ["en", "EN"],
];
const TIERS = ["", "1", "2", "3", "4", "5"].map((n) => [
  n,
  n ? `Tier ${n}` : "All tiers",
]);
const ACTS = [["", "All activations"], ...Object.entries(ACTIVATION_LABELS)];
const RANKED = { all: "All", ranked: "Ranked", unranked: "Unranked" };
const R_OPTS = Object.entries(RANKED);
const ORIGIN = { all: "All", official: "Official", custom: "Custom" };
const O_OPTS = Object.entries(ORIGIN);
const EMPTY_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400";
const BTN = "rounded-md px-3 py-1 text-sm font-medium";
const FIELD_CLS =
  "rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none";
const CLEAR_CLS =
  "rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700";

export function TalentsView(p: TalentsViewProps) {
  const [f, setF] = useState(tf.DEFAULT_TALENT_FILTERS);
  const sorted = sortTalents(p.talents, p.language);
  const visible = sorted.filter((t) => tf.matchesTalentFilters(t, f));
  const active = tf.hasActiveTalentFilters(f);
  const has = sorted.length > 0;
  const reset = () => setF(tf.DEFAULT_TALENT_FILTERS);
  const set = (x: Partial<tf.TalentFilters>) => setF((s) => ({ ...s, ...x }));
  const sel = (l: string, v: string, o: string[][], f: (x: string) => void) => (
    <select
      aria-label={`Filter by ${l}`}
      value={v}
      onChange={(e) => f(e.target.value)}
      className={FIELD_CLS}
    >
      {o.map(([k, t]) => (
        <option key={k} value={k}>
          {t}
        </option>
      ))}
    </select>
  );
  const btn = (label: string) => (
    <button type="button" onClick={reset} className={CLEAR_CLS}>
      {label}
    </button>
  );
  const n = active ? `${visible.length} of ${sorted.length}` : sorted.length;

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
        {has && (
          <>
            <input
              type="search"
              aria-label="Search talents"
              placeholder="Search talents in FR or EN…"
              value={f.query}
              onChange={(e) => set({ query: e.target.value })}
              className={`${FIELD_CLS} w-full max-w-xs`}
            />
            {sel("tier", `${f.tier ?? ""}`, TIERS, (v) =>
              set({ tier: v ? Number(v) : null }),
            )}
            {sel("activation", f.activation ?? "", ACTS, (v) =>
              set({
                activation: talentActivationSchema.safeParse(v).data ?? null,
              }),
            )}
            {sel("ranked", f.ranked, R_OPTS, (v) =>
              set({ ranked: tf.parseRankedFilter(v) }),
            )}
            {sel("origin", f.origin, O_OPTS, (v) =>
              set({ origin: tf.parseOriginFilter(v) }),
            )}
            {active && btn("Clear filters")}
          </>
        )}
      </div>
      {has && <p className="text-sm text-slate-300">{n} talents</p>}
      {sorted.length === 0 ? (
        <p className={EMPTY_CLS}>
          No talents found in DATA_DIR/talents. Add a .json file and click
          Refresh.
        </p>
      ) : visible.length === 0 ? (
        <div className={`${EMPTY_CLS} space-y-2`}>
          <p>No talents match the current filters.</p>
          {btn("Reset filters")}
        </div>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {visible.map((t) => (
            <TalentCard
              key={t.id}
              talent={t}
              globalLanguage={p.language}
              ruleLookup={p.ruleLookup}
            />
          ))}
        </div>
      )}
    </div>
  );
}
