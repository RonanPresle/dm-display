import { useState } from "react";
import { ALL_WORLDS, NavBar, type ScreenTab } from "./components/NavBar";
import { WarningBanner } from "./components/WarningBanner";
import { useDmData } from "./hooks/useDmData";

const TAB_TITLES: Record<ScreenTab, string> = {
  npcs: "NPCs",
  combat: "Combat",
  scenario: "Scenario",
};

export function App() {
  const { worlds, npcs, warnings, isLoading } = useDmData();
  const [activeTab, setActiveTab] = useState<ScreenTab>("npcs");
  const [selectedWorld, setSelectedWorld] = useState(ALL_WORLDS);
  const scopeLabel = selectedWorld || "All worlds";
  const scopedNpcs =
    selectedWorld === ALL_WORLDS
      ? npcs
      : npcs.filter((n) => n.world === selectedWorld);
  const title = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <NavBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        worlds={worlds}
        selectedWorld={selectedWorld}
        onWorldChange={setSelectedWorld}
        onRefresh={() => {}}
        isLoading={isLoading}
      />
      <WarningBanner warnings={warnings} />
      <main className="mx-auto max-w-6xl p-6">
        {isLoading && worlds.length === 0 && npcs.length === 0 ? (
          <p className="text-slate-400">Loading data…</p>
        ) : (
          <section role="tabpanel" aria-label={title} className="space-y-2">
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="text-sm text-slate-400">{scopeLabel}</p>
            {activeTab === "npcs" && (
              <p className="text-sm text-slate-300">{scopedNpcs.length} NPCs</p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
