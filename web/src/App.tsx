import { useState } from "react";
import { ALL_WORLDS, NavBar } from "./components/NavBar";
import { useDmData } from "./hooks/useDmData";

export function App() {
  const { worlds, npcs, isLoading } = useDmData();
  const [selectedWorld, setSelectedWorld] = useState(ALL_WORLDS);
  const scopeLabel = selectedWorld || "All worlds";
  const scopedNpcs =
    selectedWorld === ALL_WORLDS
      ? npcs
      : npcs.filter((n) => n.world === selectedWorld);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <NavBar
        activeTab="npcs"
        onTabChange={() => {}}
        worlds={worlds}
        selectedWorld={selectedWorld}
        onWorldChange={setSelectedWorld}
        onRefresh={() => {}}
        isLoading={isLoading}
      />
      <main className="mx-auto max-w-6xl p-6">
        {isLoading && worlds.length === 0 && npcs.length === 0 ? (
          <p className="text-slate-400">Loading data…</p>
        ) : (
          <section role="tabpanel" aria-label="NPCs" className="space-y-2">
            <h2 className="text-xl font-semibold">NPCs</h2>
            <p className="text-sm text-slate-400">{scopeLabel}</p>
            <p className="text-sm text-slate-300">{scopedNpcs.length} NPCs</p>
          </section>
        )}
      </main>
    </div>
  );
}
