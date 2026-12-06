import type { MusicTrack, NpcRecord, WorldSummary } from "@dm-display/shared";
import { useMemo, useState, type ReactNode } from "react";
import { CombatView } from "./components/CombatView";
import { MusicPlayer } from "./components/MusicPlayer";
import { ALL_WORLDS, NavBar, type ScreenTab } from "./components/NavBar";
import { NpcCardsView } from "./components/NpcCardsView";
import { PortraitModal } from "./components/PortraitModal";
import { RulesDrawer } from "./components/RulesDrawer";
import { TalentsView } from "./components/TalentsView";
import { WarningBanner } from "./components/WarningBanner";
import { useCombat } from "./hooks/useCombat";
import { useDmData } from "./hooks/useDmData";
import { useMusic } from "./hooks/useMusic";
import { useTalentLanguage } from "./hooks/useTalentLanguage";
import { resolveCurrentTrack } from "./utils/currentTrack";
import { withTalentLookup } from "./utils/ruleLookup";

const TAB_TITLES: Record<ScreenTab, string> = {
  npcs: "NPCs",
  combat: "Combat",
  scenario: "Scenario",
  talents: "Talents",
};

function scopeToWorld(
  selected: string,
  worlds: WorldSummary[],
  npcs: NpcRecord[],
) {
  const known = worlds.some((w) => w.name === selected);
  const activeWorld = selected !== ALL_WORLDS && known ? selected : ALL_WORLDS;
  const scopedNpcs =
    activeWorld === ALL_WORLDS
      ? npcs
      : npcs.filter((n) => n.world === activeWorld);
  return { activeWorld, scopedNpcs };
}

type StatusInput = {
  error: string | null;
  isLoading: boolean;
  worlds: unknown[];
  npcs: unknown[];
  talents: unknown[];
  activeTab: ScreenTab;
};

function dataStatus(d: StatusInput) {
  const { error, worlds } = d;
  const isEmpty = !worlds.length && !d.npcs.length && !d.talents.length;
  if (error)
    return (
      <section
        role="alert"
        className="rounded-lg border border-red-500/40 bg-red-950/40 p-4 text-red-200"
      >
        <p className="font-medium">{error}</p>
        <p className="mt-1 text-sm text-red-300">
          Verify DATA_DIR and click Refresh.
        </p>
      </section>
    );
  if (d.isLoading && isEmpty)
    return <p className="text-slate-400">Loading data…</p>;
  if (!worlds.length && d.activeTab !== "talents")
    return (
      <p className="text-slate-400">
        No worlds found in DATA_DIR. Add a world folder and click Refresh.
      </p>
    );
  return null;
}

export function App() {
  const {
    worlds,
    npcs,
    rules,
    ruleLookup,
    talents,
    talentLookup,
    warnings,
    isLoading,
    error,
    refresh,
  } = useDmData();
  const music = useMusic();
  const combat = useCombat(npcs);
  const [talentLanguage, setTalentLanguage] = useTalentLanguage();
  const markupLookup = useMemo(
    () => withTalentLookup(ruleLookup, talentLookup, talentLanguage),
    [ruleLookup, talentLookup, talentLanguage],
  );
  const [activeTab, setActiveTab] = useState<ScreenTab>("npcs");
  const [selectedWorld, setSelectedWorld] = useState(ALL_WORLDS);
  const [searchQuery, setSearchQuery] = useState("");
  const [zoomedPortrait, setZoomedPortrait] = useState<string | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<MusicTrack | null>(null);
  const currentTrack = useMemo(
    () => resolveCurrentTrack(music.tracks, selectedTrack),
    [music.tracks, selectedTrack],
  );
  const { activeWorld, scopedNpcs } = scopeToWorld(selectedWorld, worlds, npcs);
  const scopeLabel = activeWorld || "All worlds";
  const title = TAB_TITLES[activeTab];
  const showMusicBar = music.tracks.length > 0 || music.error !== null;
  const status: ReactNode = dataStatus({
    error,
    isLoading,
    worlds,
    npcs,
    talents,
    activeTab,
  });

  return (
    <div className="min-h-screen">
      <NavBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        worlds={worlds}
        selectedWorld={activeWorld}
        onWorldChange={setSelectedWorld}
        onRefresh={() => void Promise.all([refresh(), music.refresh()])}
        isLoading={isLoading || music.isLoading}
        combatCount={combat.combatants.length}
        onOpenRules={() => setRulesOpen(true)}
        rulesOpen={rulesOpen}
      />
      <WarningBanner warnings={[...warnings, ...music.warnings]} />
      <main className={`mx-auto max-w-6xl p-6${showMusicBar ? " pb-24" : ""}`}>
        {status ?? (
          <section role="tabpanel" aria-label={title} className="space-y-2">
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="text-sm text-slate-400">
              {activeTab === "talents" ? "All worlds (global)" : scopeLabel}
            </p>
            {activeTab === "npcs" && (
              <NpcCardsView
                npcs={scopedNpcs}
                showWorld={activeWorld === ALL_WORLDS}
                ruleLookup={markupLookup}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onPortraitClick={setZoomedPortrait}
                onAddToCombat={combat.addCombatants}
              />
            )}
            {activeTab === "combat" && (
              <CombatView
                npcs={scopedNpcs}
                allNpcs={npcs}
                showWorld={activeWorld === ALL_WORLDS}
                ruleLookup={markupLookup}
                combatants={combat.combatants}
                onAdd={combat.addCombatants}
                onWoundsChange={combat.setWounds}
                onStrainChange={combat.setStrain}
                onColorChange={combat.setColor}
                onRemove={combat.removeCombatant}
                onClear={combat.clearCombat}
                onPortraitClick={setZoomedPortrait}
              />
            )}
            {activeTab === "talents" && (
              <TalentsView
                talents={talents}
                language={talentLanguage}
                onLanguageChange={setTalentLanguage}
                ruleLookup={markupLookup}
              />
            )}
          </section>
        )}
      </main>
      {showMusicBar && (
        <MusicPlayer
          tracks={music.tracks}
          activeWorld={activeWorld}
          currentTrack={currentTrack}
          onSelectTrack={setSelectedTrack}
          loadError={music.error}
        />
      )}
      {zoomedPortrait && (
        <PortraitModal
          src={zoomedPortrait}
          onClose={() => setZoomedPortrait(null)}
        />
      )}
      {rulesOpen && (
        <RulesDrawer rules={rules} onClose={() => setRulesOpen(false)} />
      )}
    </div>
  );
}
