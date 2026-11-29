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

export function NavBar(_props: NavBarProps) {
  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3">
        <h1 className="text-lg font-semibold tracking-tight text-slate-100">
          DM Display
        </h1>
      </div>
    </header>
  );
}
