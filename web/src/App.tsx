import { ALL_WORLDS, NavBar } from "./components/NavBar";
import { useDmData } from "./hooks/useDmData";

export function App() {
  const { worlds, npcs, isLoading } = useDmData();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <NavBar
        activeTab="npcs"
        onTabChange={() => {}}
        worlds={worlds}
        selectedWorld={ALL_WORLDS}
        onWorldChange={() => {}}
        onRefresh={() => {}}
        isLoading={isLoading}
      />
      <main className="mx-auto max-w-6xl p-6">
        {isLoading && worlds.length === 0 && npcs.length === 0 ? (
          <p className="text-slate-400">Loading data…</p>
        ) : (
          <section role="tabpanel" aria-label="NPCs" className="space-y-2">
            <h2 className="text-xl font-semibold">NPCs</h2>
            <p className="text-sm text-slate-400">All worlds</p>
            <p className="text-sm text-slate-300">{npcs.length} NPCs</p>
          </section>
        )}
      </main>
    </div>
  );
}
