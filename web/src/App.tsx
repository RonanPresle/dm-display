import type { MusicTrack, NpcRecord, WorldSummary } from "@dm-display/shared";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { CombatView } from "./components/CombatView";
import { MusicPlayer } from "./components/MusicPlayer";
import { NavBar } from "./components/NavBar";
import { NpcCardsView } from "./components/NpcCardsView";
import { DEFAULT_NPC_FILTERS } from "./utils/npcFilters";
import { selectionAfterWorldChange } from "./utils/npcSelection";
import {
  DEFAULT_TALENT_FILTERS,
  type TalentFilters,
} from "./utils/talentFilter";
import { filtersForTalent } from "./utils/talentGoTo";
import { IllustrationsView } from "./components/IllustrationsView";
import { ScenarioView } from "./components/ScenarioView";
import { useScenario } from "./hooks/useScenario";
import { PortraitModal } from "./components/PortraitModal";
import { ResourceError } from "./components/ResourceError";
import { NamesDrawer } from "./components/NamesDrawer";
import { NAME_TYPES } from "./data/names";
import { RulesDrawer, RulesError } from "./components/RulesDrawer";
import { TalentsView } from "./components/TalentsView";
import { Toast } from "./components/Toast";
import { TranslationsDrawer } from "./components/TranslationsDrawer";
import { WarningsDrawer } from "./components/WarningsDrawer";
import { useCombat } from "./hooks/useCombat";
import { GoToRulesContext, useGoToRules } from "./hooks/useGoToRules";
import { GoToTalentsContext, type TalentFocus } from "./hooks/useGoToTalents";
import { PopoverTreeProvider } from "./hooks/usePopoverTree";
import { OverlayStackContext, useOverlayStack } from "./hooks/useOverlay";
import {
  useIllustrations,
  useMusic,
  useNpcs,
  useRules,
  useSkills,
  useTranslations,
  useTalents,
  useWorlds,
} from "./hooks/resources";
import { useShellShortcuts } from "./hooks/useShellShortcuts";
import { ToastContext, useToastState } from "./hooks/useToast";
import { browserTimers, type Timers } from "./utils/timers";
import { useLanguage } from "./hooks/useLanguage";
import { useTheme } from "./hooks/useTheme";
import {
  CATALOGS,
  loadErrorText,
  type Catalog,
  type LoadError,
} from "./i18n/catalog";
import { LanguageContext, useCatalog } from "./i18n/useCatalog";
import type { LoadOutcome } from "./utils/apiResponse";
import { resolveCurrentTrack } from "./utils/currentTrack";
import { ALL_WORLDS, PAGES, type Page } from "./utils/pages";
import { initialNameSession } from "./utils/nameSession";
import {
  createRuleLookup,
  ruleCategories,
  withSkills,
  withTalentLookup,
} from "./utils/ruleLookup";
import {
  focusSearch,
  searchTargetName,
  type Drawer,
} from "./utils/searchTarget";
import * as shellPrefs from "./utils/shellPrefs";
import { createTalentLookup } from "./utils/talentLookup";
import type { ShellAction } from "./utils/shortcuts";
import { THEME_TOGGLE_ENABLED } from "./utils/theme";

/** Pages whose Filter bar carries the Page title, so the panel adds no heading. */
const TITLED_BY_FILTER_BAR: ReadonlySet<Page> = new Set([
  "npcs",
  "talents",
  "images",
]);

/** Pages laid out edge to edge in columns that scroll on their own (canvas). */
const FULL_BLEED: ReadonlySet<Page> = new Set(["combat"]);

type PagePanelProps = {
  label: string;
  /** Edge to edge, no title or scope line; the Page's columns scroll. */
  bleed: boolean;
  hasHeading: boolean;
  scope: string;
  active: boolean;
  children: ReactNode;
};

/** A mounted Page: inactive ones stay rendered but hidden and inert (ADR 0001). */
/** Counts the times `open` went from true to false. */
function useCloseCount(open: boolean) {
  const [wasOpen, setWasOpen] = useState(false);
  const [closes, setCloses] = useState(0);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setCloses((n) => n + 1);
  }
  return closes;
}

function PagePanel({
  label,
  bleed,
  hasHeading,
  scope,
  active,
  children,
}: PagePanelProps) {
  return (
    <section
      role="tabpanel"
      aria-label={label}
      inert={!active}
      style={{ visibility: active ? "visible" : "hidden" }}
      className={`absolute inset-0 overflow-y-auto ${bleed ? "flex flex-col lg:overflow-hidden" : ""}`}
    >
      {bleed ? (
        children
      ) : (
        <div className="space-y-2 p-6">
          {hasHeading && <h2 className="text-xl font-semibold">{label}</h2>}
          <p className="text-sm text-slate-400">{scope}</p>
          {children}
        </div>
      )}
    </section>
  );
}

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
  error: LoadError | null;
  isLoading: boolean;
  worlds: unknown[];
};

const BANNER = "shrink-0 border-b px-6 py-3 text-sm";

/**
 * The DATA_DIR banner: loading, the `/api/worlds` error and "no Worlds" sit
 * above the Pages, never instead of them.
 */
function StatusBanner(d: StatusInput) {
  const { error, worlds } = d;
  const { tx } = useCatalog();
  if (error)
    return (
      <section
        role="alert"
        className={`${BANNER} border-red-500/40 bg-red-950/40 text-red-200`}
      >
        <p className="font-medium">{loadErrorText(tx, error)}</p>
        <p className="mt-1 text-red-300">{tx.dataDir.checkAndRefresh}</p>
      </section>
    );
  const message = d.isLoading
    ? tx.dataDir.loading
    : !worlds.length && tx.dataDir.noWorlds;
  if (!message) return null;
  return (
    <output className={`${BANNER} block border-divider text-slate-400`}>
      {message}
    </output>
  );
}

/** The refresh Toast; none when a newer refresh superseded this one. */
function refreshMessage(tx: Catalog, outcomes: LoadOutcome[]) {
  if (outcomes.includes("superseded")) return null;
  return outcomes.every((o) => o === "ok")
    ? tx.refresh.done
    : tx.refresh.failed;
}

/** Rules and talents both resolve the markup of the Pages that show these. */
function MarkupAlerts(p: {
  rulesError: string | null;
  talentsError: string | null;
}) {
  const { tx } = useCatalog();
  return (
    <>
      {p.rulesError && <RulesError error={p.rulesError} />}
      {p.talentsError && (
        <ResourceError message={tx.talents.unavailable(p.talentsError)} />
      )}
    </>
  );
}

type AppProps = { timers?: Timers; themeToggleEnabled?: boolean };

/** The GM screen, under the Language every catalog text is read in. */
export function App(props: AppProps) {
  const language = useLanguage();
  return (
    <LanguageContext value={language.language}>
      <Shell {...props} language={language} />
    </LanguageContext>
  );
}

/** The drawer each toggle shortcut opens. */
const DRAWER_OF = { toggleRules: "rules", toggleNames: "names" } as const;

function NamesDrawerSlot({
  timers,
  open,
  onClose,
}: {
  timers: Timers;
  open: boolean;
  onClose: () => void;
}) {
  // Held here, not in the drawer: the batch outlives closing the drawer.
  const [session, setSession] = useState(() => initialNameSession(NAME_TYPES));
  return open ? (
    <NamesDrawer
      sections={NAME_TYPES}
      session={session}
      onSession={setSession}
      random={Math.random}
      timers={timers}
      copy={(text) => navigator.clipboard.writeText(text)}
      onClose={onClose}
    />
  ) : null;
}

/** The catalog once its first load has ended (a failure leaves it empty). */
const loadedIllustrations = (r: ReturnType<typeof useIllustrations>) =>
  r.isLoading ? null : r.illustrations;

function Shell({
  timers = browserTimers,
  themeToggleEnabled = THEME_TOGGLE_ENABLED,
  language,
}: AppProps & { language: ReturnType<typeof useLanguage> }) {
  const worlds = useWorlds();
  const rules = useRules();
  const talents = useTalents();
  const npcLoad = useNpcs();
  const music = useMusic();
  const translations = useTranslations();
  // NPC sheets show Skill names.
  const skills = useSkills();
  const illustrations = useIllustrations();
  const resources = [
    worlds,
    rules,
    talents,
    npcLoad,
    music,
    skills,
    illustrations,
  ];
  // Loads and refreshes with the others; it has no warnings of its own.
  const loads = [...resources, translations];
  // A DATA_DIR error already shows in the one banner, so no other load error.
  const tx = CATALOGS[language.language];
  const loadError = (r: { error: LoadError | null }) =>
    worlds.error || !r.error ? null : loadErrorText(tx, r.error);
  // `rules` is a new object each render; its lists only change on a load.
  const { states: ruleStates, qualities: ruleQualities } = rules;
  const ruleCats = useMemo(
    () =>
      ruleCategories(
        {
          states: ruleStates,
          qualities: ruleQualities,
          skills: skills.skills,
        },
        tx,
      ),
    [ruleStates, ruleQualities, skills.skills, tx],
  );
  const ruleLookup = useMemo(() => createRuleLookup(ruleCats), [ruleCats]);
  const rulesError = loadError(rules);
  const talentLookup = useMemo(
    () => createTalentLookup(talents.talents),
    [talents.talents],
  );
  const markupAlerts = (
    <MarkupAlerts rulesError={rulesError} talentsError={loadError(talents)} />
  );
  const illustrationsError = loadError(illustrations);
  const { npcs } = npcLoad;
  const npcsError = loadError(npcLoad);
  const npcsAlert = npcsError && (
    <ResourceError message={tx.npcs.unavailable(npcsError)} />
  );
  const combat = useCombat(npcs);
  const markupLookup = useMemo(
    () => withSkills(withTalentLookup(ruleLookup, talentLookup), skills.skills),
    [ruleLookup, talentLookup, skills.skills],
  );
  const [activePage, setActivePage] = useState(shellPrefs.loadPage);
  const [selectedWorld, setSelectedWorld] = useState(shellPrefs.loadWorld);
  const { activeWorld, scopedNpcs } = useMemo(
    () => scopeToWorld(selectedWorld, worlds.worlds, npcs),
    [selectedWorld, worlds.worlds, npcs],
  );
  const scenario = useScenario(activeWorld);
  const goToPage = useCallback((page: Page) => {
    setActivePage(page);
    shellPrefs.savePage(page);
  }, []);
  // Kept while the Page stays mounted; filters never clear it (ADR 0001).
  const [selectedNpcId, setSelectedNpcId] = useState<string | null>(null);
  const openInNpc = useCallback(
    (npcId: string) => {
      setSelectedNpcId(npcId);
      goToPage("npcs");
    },
    [goToPage],
  );
  const selectedNpc = useMemo(
    () => npcs.find((n) => n.id === selectedNpcId),
    [npcs, selectedNpcId],
  );
  const selectNpc = useCallback(
    (npc: NpcRecord) => setSelectedNpcId(npc.id),
    [],
  );
  // Saved only when the GM picks: a stored World still loading isn't dropped.
  const pickWorld = (world: string) => {
    setSelectedNpcId((id) => selectionAfterWorldChange(id, npcs, world));
    setSelectedWorld(world);
    shellPrefs.saveWorld(world);
  };
  // Above the Pages, so the Filter bar survives Page switches and World changes.
  const [npcFilters, setNpcFilters] = useState(DEFAULT_NPC_FILTERS);
  const [talentFilters, setTalentFilters] = useState(DEFAULT_TALENT_FILTERS);
  // An ordinary search state: any Filter bar change drops it.
  const [highlightedTalent, setHighlightedTalent] = useState<string | null>(
    null,
  );
  const changeTalentFilters = useCallback((next: TalentFilters) => {
    setHighlightedTalent(null);
    setTalentFilters(next);
  }, []);
  const clearNpcFilters = useCallback(
    () => setNpcFilters(DEFAULT_NPC_FILTERS),
    [],
  );
  const clearTalentFilters = useCallback(
    () => changeTalentFilters(DEFAULT_TALENT_FILTERS),
    [changeTalentFilters],
  );
  const goToTalents = useCallback(
    (talent: TalentFocus) => {
      setTalentFilters(filtersForTalent(talent.name));
      setHighlightedTalent(talent.id);
      goToPage("talents");
    },
    [goToPage],
  );
  const [zoomedPortrait, setZoomedPortrait] = useState<string | null>(null);
  // One drawer at a time: opening one closes the others.
  const [drawer, setDrawer] = useState<Drawer | null>(null);
  const rulesOpen = drawer === "rules";
  const rulesCloses = useCloseCount(rulesOpen);
  const { drawerKey, drawerFocus, goToRules } = useGoToRules(rulesOpen, () =>
    setDrawer("rules"),
  );
  const warnings = resources.flatMap((r) => r.warnings);
  // A refresh that clears every warning also closes their drawer.
  if (drawer === "warnings" && warnings.length === 0) setDrawer(null);
  const toggleDrawer = useCallback(
    (next: Drawer) => setDrawer((open) => (open === next ? null : next)),
    [],
  );
  const overlays = useOverlayStack();
  const toast = useToastState(timers);
  const { theme, toggle: toggleTheme } = useTheme(themeToggleEnabled);
  const { toggle: toggleLanguage } = language;
  const refreshAll = async () => {
    const message = refreshMessage(
      tx,
      await Promise.all([...loads.map((r) => r.refresh()), scenario.refresh()]),
    );
    if (message) toast.show(message);
  };
  useShellShortcuts(
    useCallback(
      (action: ShellAction) => {
        if (action.kind === "closeOverlay") return overlays.closeTop();
        if (action.kind === "toggleTheme") {
          toggleTheme?.();
          return toggleTheme !== null;
        }
        if (action.kind === "focusSearch") {
          const name = searchTargetName(activePage, drawer);
          return name !== null && focusSearch(document, name);
        }
        if (action.kind === "toggleLanguage") toggleLanguage();
        else if (action.kind === "page") goToPage(action.page);
        else toggleDrawer(DRAWER_OF[action.kind]);
        return true;
      },
      [
        goToPage,
        toggleDrawer,
        toggleTheme,
        toggleLanguage,
        overlays,
        activePage,
        drawer,
      ],
    ),
  );
  const [selectedTrack, setSelectedTrack] = useState<MusicTrack | null>(null);
  const currentTrack = useMemo(
    () => resolveCurrentTrack(music.tracks, selectedTrack),
    [music.tracks, selectedTrack],
  );
  const scopeLabel = activeWorld || tx.shell.allWorlds;
  const showMusicBar = music.tracks.length > 0 || music.error !== null;

  const {
    slots,
    currentSlot,
    round,
    addSlot,
    switchSlotSide,
    removeSlot,
    combatants,
    playableIds,
    fillSlot,
    undoSlot,
    nextSlot,
    resetTurnOrder,
  } = combat;
  const initiative = useMemo(
    () => ({
      slots,
      currentSlot,
      round,
      onAddSlot: addSlot,
      onSwitchSlot: switchSlotSide,
      onRemoveSlot: removeSlot,
      combatants,
      playableIds,
      onFill: fillSlot,
      onUndo: undoSlot,
      onNext: nextSlot,
      onReset: resetTurnOrder,
    }),
    [
      slots,
      currentSlot,
      round,
      addSlot,
      switchSlotSide,
      removeSlot,
      combatants,
      playableIds,
      fillSlot,
      undoSlot,
      nextSlot,
      resetTurnOrder,
    ],
  );

  const pages: Record<Page, ReactNode> = {
    scenario: (
      <ScenarioView
        timers={timers}
        world={activeWorld}
        state={scenario.state}
        ruleLookup={markupLookup}
        npcs={npcs}
        illustrations={loadedIllustrations(illustrations)}
        onPortraitClick={setZoomedPortrait}
        onAddToCombat={combat.addCombatants}
      />
    ),
    combat: (
      <>
        <div className="space-y-2 px-5 pt-3 empty:hidden">
          {npcsAlert}
          {markupAlerts}
        </div>
        <CombatView
          npcs={scopedNpcs}
          allNpcs={npcs}
          showWorld={activeWorld === ALL_WORLDS}
          ruleLookup={markupLookup}
          criticalInjuries={rules.criticalInjuries}
          combatants={combat.combatants}
          selectedCombatantId={combat.selectedCombatantId}
          onSelect={combat.selectCombatant}
          onOpenInNpc={openInNpc}
          initiative={initiative}
          onAdd={combat.addCombatants}
          onWoundsChange={combat.setWounds}
          onStrainChange={combat.setStrain}
          onColorChange={combat.setColor}
          states={rules.states}
          onConditionAdd={combat.addCondition}
          onConditionRemove={combat.removeCondition}
          onCritAdd={combat.addCrit}
          onMinionCrit={combat.dropMinion}
          onCritHeal={combat.healCrit}
          onRemove={combat.removeCombatant}
          onClear={combat.clearCombat}
          onPortraitClick={setZoomedPortrait}
        />
      </>
    ),
    npcs: (
      <>
        {npcsAlert}
        {markupAlerts}
        <NpcCardsView
          npcs={scopedNpcs}
          showWorld={activeWorld === ALL_WORLDS}
          ruleLookup={markupLookup}
          filters={npcFilters}
          onFiltersChange={setNpcFilters}
          onClearFilters={clearNpcFilters}
          onSelect={selectNpc}
          selectedNpc={selectedNpc}
          onPortraitClick={setZoomedPortrait}
          onAddToCombat={combat.addCombatants}
        />
      </>
    ),
    talents: (
      <>
        {markupAlerts}
        <TalentsView
          talents={talents.talents}
          ruleLookup={markupLookup}
          filters={talentFilters}
          onFiltersChange={changeTalentFilters}
          onClearFilters={clearTalentFilters}
          highlightedId={highlightedTalent}
        />
      </>
    ),
    images: (
      <IllustrationsView
        illustrations={illustrations.illustrations}
        world={activeWorld}
        error={illustrationsError}
      />
    ),
  };

  return (
    <OverlayStackContext value={overlays}>
      <PopoverTreeProvider
        resetKey={`${activePage}:${rulesCloses}`}
        timers={timers}
      >
        <GoToRulesContext value={goToRules}>
          <GoToTalentsContext value={goToTalents}>
            <ToastContext value={toast.show}>
              <div className="flex h-screen flex-col overflow-hidden">
                <NavBar
                  activePage={activePage}
                  onPageChange={goToPage}
                  worlds={worlds.worlds}
                  selectedWorld={activeWorld}
                  onWorldChange={pickWorld}
                  onRefresh={() => void refreshAll()}
                  isLoading={loads.some((r) => r.isLoading)}
                  combatCount={combat.combatants.length}
                  onOpenRules={() => setDrawer("rules")}
                  rulesOpen={rulesOpen}
                  namesOpen={drawer === "names"}
                  onToggleNames={() => toggleDrawer("names")}
                  translationsOpen={drawer === "translations"}
                  onToggleTranslations={() => toggleDrawer("translations")}
                  warningCount={warnings.length}
                  warningsOpen={drawer === "warnings"}
                  onToggleWarnings={() => toggleDrawer("warnings")}
                  themeToggle={toggleTheme && { theme, onToggle: toggleTheme }}
                  onLanguageChange={language.setLanguage}
                />
                {/* Drawers below the header fill this area (canvas). */}
                <div className="relative flex min-h-0 flex-1 flex-col">
                  <StatusBanner
                    error={worlds.error}
                    isLoading={worlds.isLoading}
                    worlds={worlds.worlds}
                  />
                  <main className="relative min-h-0 flex-1">
                    {PAGES.map((page) => (
                      <PagePanel
                        key={page}
                        label={tx.pages[page]}
                        bleed={FULL_BLEED.has(page)}
                        hasHeading={!TITLED_BY_FILTER_BAR.has(page)}
                        scope={
                          page === "talents"
                            ? tx.shell.allWorldsGlobal
                            : scopeLabel
                        }
                        active={page === activePage}
                      >
                        {pages[page]}
                      </PagePanel>
                    ))}
                    <Toast message={toast.message} />
                  </main>
                  {showMusicBar && (
                    <MusicPlayer
                      tracks={music.tracks}
                      activeWorld={activeWorld}
                      currentTrack={currentTrack}
                      onSelectTrack={setSelectedTrack}
                      loadError={music.error && loadErrorText(tx, music.error)}
                    />
                  )}
                  <NamesDrawerSlot
                    timers={timers}
                    open={drawer === "names"}
                    onClose={() => setDrawer(null)}
                  />
                  {drawer === "translations" && (
                    <TranslationsDrawer
                      report={translations}
                      error={loadError(translations)}
                      onClose={() => setDrawer(null)}
                    />
                  )}
                  {drawer === "warnings" && (
                    <WarningsDrawer
                      warnings={warnings}
                      onClose={() => setDrawer(null)}
                    />
                  )}
                  {rulesOpen && (
                    <RulesDrawer
                      key={drawerKey}
                      focus={drawerFocus}
                      rules={ruleCats}
                      criticalInjuries={rules.criticalInjuries}
                      ruleLookup={markupLookup}
                      error={rulesError}
                      onClose={() => setDrawer(null)}
                    />
                  )}
                </div>
                {zoomedPortrait && (
                  <PortraitModal
                    src={zoomedPortrait}
                    onClose={() => setZoomedPortrait(null)}
                  />
                )}
              </div>
            </ToastContext>
          </GoToTalentsContext>
        </GoToRulesContext>
      </PopoverTreeProvider>
    </OverlayStackContext>
  );
}
