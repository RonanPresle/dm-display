import type { WorldSummary } from "@dm-display/shared";

export type ScreenTab = "npcs" | "combat" | "scenario";

export const ALL_WORLDS = "";

export type NavBarProps = {
  activeTab: ScreenTab;
  onTabChange: (tab: ScreenTab) => void;
  worlds: WorldSummary[];
  selectedWorld: string;
  onWorldChange: (world: string) => void;
  onRefresh: () => void;
  isLoading: boolean;
};

const TABS: { id: ScreenTab; label: string }[] = [
  { id: "npcs", label: "NPCs" },
  { id: "combat", label: "Combat" },
  { id: "scenario", label: "Scenario" },
];

export function NavBar({
  activeTab,
  onTabChange,
  worlds,
  selectedWorld,
  onWorldChange,
  onRefresh,
  isLoading,
}: NavBarProps) {
  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3">
        <div className="flex items-center gap-6">
          <h1 className="text-lg font-semibold tracking-tight text-slate-100">
            DM Display
          </h1>
          <div
            role="tablist"
            aria-label="Screens"
            className="flex items-center gap-1 rounded-lg bg-slate-950/80 p-1"
          >
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onTabChange(tab.id)}
                  className={
                    selected
                      ? "rounded-md bg-slate-800 px-3 py-1.5 text-sm font-medium text-amber-300"
                      : "rounded-md px-3 py-1.5 text-sm font-medium text-slate-400 hover:text-slate-100"
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select
            aria-label="World filter"
            value={selectedWorld}
            onChange={(event) => onWorldChange(event.target.value)}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
          >
            <option value={ALL_WORLDS}>All worlds</option>
            {worlds.map((world) => (
              <option key={world.name} value={world.name}>
                {world.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            aria-busy={isLoading}
            className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-100 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
      </div>
    </header>
  );
}
