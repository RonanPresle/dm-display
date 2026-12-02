import type { WorldSummary } from "@dm-display/shared";

export type ScreenTab = "npcs" | "combat" | "scenario" | "talents";
export const ALL_WORLDS = "";

export type NavBarProps = {
  activeTab: ScreenTab;
  onTabChange: (tab: ScreenTab) => void;
  worlds: WorldSummary[];
  selectedWorld: string;
  onWorldChange: (world: string) => void;
  onRefresh: () => void;
  isLoading: boolean;
  combatCount?: number;
  onOpenRules?: () => void;
  rulesOpen?: boolean;
};

const TABS: readonly [ScreenTab, string][] = [
  ["npcs", "NPCs"],
  ["combat", "Combat"],
  ["scenario", "Scenario"],
  ["talents", "Talents"],
];

const TAB_CLS = "rounded-md px-3 py-1.5 text-sm font-medium";
const CTRL_CLS = "rounded-md border border-slate-700 px-3 py-1.5 text-sm";
const BADGE_CLS =
  "ml-1.5 rounded-full bg-amber-500/20 px-1.5 py-0.5 text-xs font-semibold text-amber-300";

export function NavBar(p: NavBarProps) {
  const combatCount = p.combatCount ?? 0;
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 bg-slate-900/90 px-6 py-3 text-slate-100 backdrop-blur">
      <div className="flex items-center gap-6">
        <h1 className="text-lg font-semibold">DM Display</h1>
        <div
          role="tablist"
          aria-label="Screens"
          className="flex gap-1 rounded-lg bg-slate-950/80 p-1"
        >
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={p.activeTab === id}
              onClick={() => p.onTabChange(id)}
              className={`${TAB_CLS} ${p.activeTab === id ? "bg-slate-800 text-amber-300" : "text-slate-400 hover:text-slate-100"}`}
            >
              {label}
              {id === "combat" && combatCount > 0 && (
                <span className={BADGE_CLS}>{combatCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <select
          aria-label="World filter"
          value={p.selectedWorld}
          onChange={(e) => p.onWorldChange(e.target.value)}
          className={`${CTRL_CLS} bg-slate-950 focus:border-amber-400 focus:outline-none`}
        >
          <option value={ALL_WORLDS}>All worlds</option>
          {p.worlds.map(({ name }) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        {p.onOpenRules && (
          <button
            type="button"
            aria-expanded={p.rulesOpen ?? false}
            aria-haspopup="dialog"
            onClick={p.onOpenRules}
            className={`${CTRL_CLS} bg-slate-800 font-medium hover:bg-slate-700`}
          >
            Rules
          </button>
        )}
        <button
          type="button"
          onClick={p.onRefresh}
          disabled={p.isLoading}
          aria-busy={p.isLoading}
          className={`${CTRL_CLS} bg-slate-800 font-medium hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50`}
        >
          Refresh
        </button>
      </div>
    </header>
  );
}
