import type {
  ApiScenarioResponse,
  NpcRecord,
  TalentRecord,
} from "@dm-display/shared";
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { CombatView } from "./components/CombatView";
import { MusicPlayer } from "./components/MusicPlayer";
import { TrackEditorSlot } from "./components/TrackEditor";
import { useTrackEditor } from "./hooks/useTrackEditor";
import { NavBar } from "./components/NavBar";
import { NpcCardsView } from "./components/NpcCardsView";
import { NpcEditorSlot } from "./components/NpcEditor";
import { useNpcEditor } from "./hooks/useNpcEditor";
import { DEFAULT_NPC_FILTERS } from "./utils/npcFilters";
import { selectionAfterWorldChange } from "./utils/npcSelection";
import {
  DEFAULT_TALENT_FILTERS,
  type TalentFilters,
} from "./utils/talentFilter";
import { filtersForTalent } from "./utils/talentGoTo";
import { targetKey, type TalentEditorTarget } from "./utils/talentEditorTarget";
import type { UsageSources } from "./utils/usageSources";
import { IllustrationEditorSlot } from "./components/IllustrationEditor";
import { IllustrationsView } from "./components/IllustrationsView";
import { ScenarioView } from "./components/ScenarioView";
import { PortraitModal } from "./components/PortraitModal";
import { ResourceError } from "./components/ResourceError";
import { NamesDrawer } from "./components/NamesDrawer";
import { NAME_TYPES } from "./data/names";
import { RuleEditorSlot } from "./components/RuleEditor";
import {
  RulesDrawer,
  RulesError,
  type RulesDrawerHandle,
} from "./components/RulesDrawer";
import { NewTalentEditor } from "./components/NewTalentEditor";
import { TalentEditor } from "./components/TalentEditor";
import { TalentsView } from "./components/TalentsView";
import { Toast } from "./components/Toast";
import { TranslationsDrawer } from "./components/TranslationsDrawer";
import { WarningsDrawer } from "./components/WarningsDrawer";
import { useCombat } from "./hooks/useCombat";
import { useEditorTarget } from "./hooks/useEditorTarget";
import { useIllustrationEditor } from "./hooks/useIllustrationEditor";
import { GoToRulesContext, useGoToRules } from "./hooks/useGoToRules";
import { GoToTalentsContext, type TalentFocus } from "./hooks/useGoToTalents";
import { PopoverTreeProvider, usePopoverStore } from "./hooks/usePopoverTree";
import { OverlayStackContext, useOverlayStack } from "./hooks/useOverlay";
import { useGameData, type GameData } from "./hooks/useGameData";
import { useShellShortcuts } from "./hooks/useShellShortcuts";
import { ToastContext, useToastState } from "./hooks/useToast";
import {
  UnsavedChangesContext,
  useUnsavedChangesRegistry,
} from "./hooks/useUnsavedChanges";
import type { RuleKind } from "./api/client";
import { ruleTargetKey, type RuleEditorTarget } from "./utils/ruleEditorTarget";
import { saveRuleChip } from "./utils/ruleChipPrefs";
import type { EditorHandle } from "./utils/leavePrompt";
import { browserTimers, type Timers } from "./utils/timers";
import { useLanguage } from "./hooks/useLanguage";
import { useTheme } from "./hooks/useTheme";
import { CATALOGS, loadErrorText, type LoadError } from "./i18n/catalog";
import { LanguageContext, useCatalog } from "./i18n/useCatalog";
import { ALL_WORLDS, PAGES, type Page } from "./utils/pages";
import { initialNameSession } from "./utils/nameSession";
import { ruleCategories } from "./utils/ruleLookup";
import {
  focusSearch,
  searchTargetName,
  type Drawer,
} from "./utils/searchTarget";
import * as shellPrefs from "./utils/shellPrefs";
import type { ShellAction } from "./utils/shortcuts";
import { THEME_TOGGLE_ENABLED } from "./utils/theme";

/** Pages whose Filter bar carries the Page title, so the panel adds no heading. */
const TITLED_BY_FILTER_BAR: ReadonlySet<Page> = new Set([
  "npcs",
  "talents",
  "images",
]);

/** Pages laid out edge to edge in columns that scroll on their own (canvas). */
const FULL_BLEED: ReadonlySet<Page> = new Set(["scenario", "combat"]);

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

const scopeToWorld = (activeWorld: string, npcs: NpcRecord[]) =>
  activeWorld === ALL_WORLDS
    ? npcs
    : npcs.filter((n) => n.world === activeWorld);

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

type TalentEditorSlotProps = {
  ref: Ref<EditorHandle>;
  /** None keeps the editor closed. */
  target: TalentEditorTarget | null;
  ruleLookup: GameData["ruleLookup"];
  active: boolean;
  onClose: () => void;
  onSaved: (id: string) => void;
  usage: UsageSources;
  onDeleted: () => void;
};

/** The talent editor over its Page, hidden with it so the draft stays. */
function TalentEditorSlot({ target, ...p }: TalentEditorSlotProps) {
  if (target === null) return null;
  const key = targetKey(target);
  return (
    <div
      className="contents"
      inert={!p.active}
      style={{ visibility: p.active ? "visible" : "hidden" }}
    >
      {target.kind === "edit" ? (
        <TalentEditor key={key} id={target.id} {...p} />
      ) : (
        <NewTalentEditor key={key} source={target.source} {...p} />
      )}
    </div>
  );
}

/** The catalog once its first load has ended (a failure leaves it empty). */
const loadedIllustrations = (r: GameData["illustrations"]) =>
  r.isLoading ? null : r.illustrations;

function Shell({
  timers = browserTimers,
  themeToggleEnabled = THEME_TOGGLE_ENABLED,
  language,
}: AppProps & { language: ReturnType<typeof useLanguage> }) {
  const tx = CATALOGS[language.language];
  const [selectedWorld, setSelectedWorld] = useState(shellPrefs.loadWorld);
  const data = useGameData(tx, selectedWorld);
  const { worlds, rules, talents, music, skills, illustrations, errors } = data;
  const markupLookup = data.ruleLookup;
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
  const markupAlerts = (
    <MarkupAlerts rulesError={errors.rules} talentsError={errors.talents} />
  );
  const { npcs } = data.npcs;
  const npcsAlert = errors.npcs && (
    <ResourceError message={tx.npcs.unavailable(errors.npcs)} />
  );
  const combat = useCombat(npcs);
  const { dispatch: combatDispatch } = combat;
  const addToCombat = useCallback(
    (npc: NpcRecord, count: number) =>
      combatDispatch({ type: "add", npc, count }),
    [combatDispatch],
  );
  const [activePage, setActivePage] = useState(shellPrefs.loadPage);
  const { activeWorld, scenario } = data;
  const scopedNpcs = useMemo(
    () => scopeToWorld(activeWorld, npcs),
    [activeWorld, npcs],
  );
  const popovers = usePopoverStore(timers);
  // No popover outlives its Page.
  const goToPage = useCallback(
    (page: Page) => {
      popovers.actions.closeAll();
      setActivePage(page);
      shellPrefs.savePage(page);
    },
    [popovers],
  );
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
  const toast = useToastState(timers);
  const unsaved = useUnsavedChangesRegistry();
  // Saved only when the GM picks: a stored World still loading isn't dropped.
  const pickWorld = (world: string) => {
    // A draft belongs to the World it was opened in: save or discard it first.
    if (unsaved.any()) return toast.show(tx.editor.unsavedWorld);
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
  const talentEditor = useEditorTarget<TalentEditorTarget>(targetKey);
  const openTalentEditor = talentEditor.open;
  const ruleEditor = useEditorTarget<RuleEditorTarget>(ruleTargetKey);
  const images = useIllustrationEditor(activeWorld, () => {
    void illustrations.refresh();
    // Its warnings name the Illustrations it cannot resolve.
    void scenario.refresh();
    void data.translations.refresh();
  });
  const worldNames = useMemo(
    () => worlds.worlds.map((w) => w.name),
    [worlds.worlds],
  );
  const npcEditor = useNpcEditor(activeWorld, worldNames);
  const { refresh: reloadScenario, saved: showSavedScenario } = scenario;
  const { refresh: reloadTranslations } = data.translations;
  const onScenarioSaved = useCallback(
    (world: string, saved: ApiScenarioResponse) => {
      showSavedScenario(world, saved);
      void reloadScenario();
      void reloadTranslations();
    },
    [showSavedScenario, reloadScenario, reloadTranslations],
  );
  // Every Page reads these resources, so each shows the saved NPC.
  const refreshAfterNpcWrite = () => {
    void data.npcs.refresh();
    // The Scenario may cite the NPC, and its warnings name it once deleted.
    void scenario.refresh();
    void data.translations.refresh();
  };
  const onNpcSaved = (id: string) => {
    npcEditor.close();
    setSelectedNpcId(id);
    refreshAfterNpcWrite();
  };
  const onNpcMoved = (from: string, to: string) => {
    combatDispatch({ type: "moveNpc", from, to });
    onNpcSaved(to);
  };
  const onNpcDeleted = (id: string) => {
    npcEditor.close();
    setSelectedNpcId((selected) => (selected === id ? null : selected));
    combatDispatch({ type: "removeNpc", npcId: id });
    refreshAfterNpcWrite();
  };
  const rulesDrawer = useRef<RulesDrawerHandle>(null);
  // Every Page resolves and warns on the Rules and what cites them.
  const refreshAfterRuleWrite = (kind: RuleKind) => {
    void (kind === "skills" ? skills : rules).refresh();
    void talents.refresh();
    void data.npcs.refresh();
    void data.translations.refresh();
  };
  const onRuleSaved = (kind: RuleKind, id: string) => {
    ruleEditor.close();
    rulesDrawer.current?.showSaved({ type: kind, id });
    saveRuleChip(kind);
    refreshAfterRuleWrite(kind);
  };
  const editTalent = useCallback(
    (id: string) => openTalentEditor({ kind: "edit", id }),
    [openTalentEditor],
  );
  const newTalent = useCallback(
    () => openTalentEditor({ kind: "create", source: null }),
    [openTalentEditor],
  );
  const duplicateTalent = useCallback(
    (source: TalentRecord) => openTalentEditor({ kind: "create", source }),
    [openTalentEditor],
  );
  const onRuleDeleted = (kind: RuleKind, id: string) => {
    ruleEditor.close();
    if (kind === "states")
      combatDispatch({ type: "removeConditionEverywhere", condition: id });
    refreshAfterRuleWrite(kind);
  };
  // Every mounted Page reads these resources, so each shows the saved talent.
  const onTalentSaved = (id: string) => {
    talentEditor.close();
    setHighlightedTalent(id);
    void talents.refresh();
    void data.translations.refresh();
  };
  // NPCs and talents that cited it now warn: theirs are the only list
  // warnings that check References, and a Scenario's check no talent.
  const onTalentDeleted = () => {
    talentEditor.close();
    void talents.refresh();
    void data.npcs.refresh();
    void data.translations.refresh();
  };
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
  // Every drawer change goes through here: no popover outlives the rules.
  const changeDrawer = useCallback(
    (next: Drawer | null) => {
      if (rulesOpen && next !== "rules") popovers.actions.closeAll();
      setDrawer(next);
    },
    [rulesOpen, popovers],
  );
  const toggleDrawer = useCallback(
    (next: Drawer) => changeDrawer(drawer === next ? null : next),
    [drawer, changeDrawer],
  );
  const closeDrawer = useCallback(() => changeDrawer(null), [changeDrawer]);
  const { drawerKey, drawerFocus, goToRules } = useGoToRules(rulesOpen, () =>
    changeDrawer("rules"),
  );
  const { warnings } = data;
  // A refresh that clears every warning also closes their drawer.
  if (drawer === "warnings" && warnings.length === 0) changeDrawer(null);
  const overlays = useOverlayStack();
  const { theme, toggle: toggleTheme } = useTheme(themeToggleEnabled);
  const { toggle: toggleLanguage } = language;
  const refreshAll = async () => {
    const message = await data.refreshAll();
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
  const tracks = useTrackEditor(music);
  const scopeLabel = activeWorld || tx.shell.allWorlds;

  /** What a delete confirmation counts. */
  const usage: UsageSources = {
    lists: [worlds, data.npcs, talents, rules, skills],
    worlds: worldNames,
    data: {
      npcs,
      combatants: combat.view.combatants,
      talents: talents.talents,
      states: rules.states,
      qualities: rules.qualities,
      skills: skills.skills,
    },
  };

  // Under a Rule editor, a Page's editor leaves Escape to it.
  const editorActive = (page: Page) =>
    activePage === page && ruleEditor.target === null;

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
        onAddToCombat={addToCombat}
        active={editorActive("scenario")}
        onSaved={onScenarioSaved}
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
          states={rules.states}
          view={combat.view}
          dispatch={combat.dispatch}
          onOpenInNpc={openInNpc}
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
          onAddToCombat={addToCombat}
          onNew={npcEditor.create}
          onEdit={npcEditor.edit}
          onDuplicate={npcEditor.duplicate}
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
          onEdit={editTalent}
          onNew={newTalent}
          onDuplicate={duplicateTalent}
        />
      </>
    ),
    images: (
      <IllustrationsView
        illustrations={illustrations.illustrations}
        world={activeWorld}
        error={errors.illustrations}
        onNew={images.create}
        onEdit={images.edit}
      />
    ),
  };

  return (
    <OverlayStackContext value={overlays}>
      <PopoverTreeProvider store={popovers}>
        <GoToRulesContext value={goToRules}>
          <GoToTalentsContext value={goToTalents}>
            <ToastContext value={toast.show}>
              <UnsavedChangesContext value={unsaved}>
                <div className="flex h-screen flex-col overflow-hidden">
                  <NavBar
                    activePage={activePage}
                    onPageChange={goToPage}
                    worlds={worlds.worlds}
                    selectedWorld={activeWorld}
                    onWorldChange={pickWorld}
                    onRefresh={() => void refreshAll()}
                    isLoading={data.isLoading}
                    combatCount={combat.view.combatants.length}
                    onOpenRules={() => changeDrawer("rules")}
                    rulesOpen={rulesOpen}
                    namesOpen={drawer === "names"}
                    onToggleNames={() => toggleDrawer("names")}
                    translationsOpen={drawer === "translations"}
                    onToggleTranslations={() => toggleDrawer("translations")}
                    warningCount={warnings.length}
                    warningsOpen={drawer === "warnings"}
                    onToggleWarnings={() => toggleDrawer("warnings")}
                    themeToggle={
                      toggleTheme && { theme, onToggle: toggleTheme }
                    }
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
                      <NpcEditorSlot
                        ref={npcEditor.ref}
                        target={npcEditor.target}
                        worlds={usage.worlds}
                        ruleLookup={markupLookup}
                        active={editorActive("npcs")}
                        onClose={npcEditor.close}
                        onSaved={onNpcSaved}
                        onDeleted={onNpcDeleted}
                        onMoved={onNpcMoved}
                        usage={usage}
                      />
                      <TalentEditorSlot
                        ref={talentEditor.ref}
                        target={talentEditor.target}
                        ruleLookup={markupLookup}
                        active={editorActive("talents")}
                        onClose={talentEditor.close}
                        onSaved={onTalentSaved}
                        onDeleted={onTalentDeleted}
                        usage={usage}
                      />
                      <IllustrationEditorSlot
                        ref={images.ref}
                        target={images.target}
                        worlds={usage.worlds}
                        active={editorActive("images")}
                        onClose={images.close}
                        onSaved={images.saved}
                        usage={usage}
                      />
                      <TrackEditorSlot
                        ref={tracks.ref}
                        target={tracks.target}
                        worlds={worldNames}
                        warnings={music.warnings}
                        isPlaying={tracks.isPlaying}
                        active={ruleEditor.target === null}
                        onClose={tracks.close}
                        onSaved={tracks.saved}
                        onDeleted={tracks.close}
                      />
                      <RuleEditorSlot
                        ref={ruleEditor.ref}
                        target={ruleEditor.target}
                        ruleLookup={markupLookup}
                        onClose={ruleEditor.close}
                        onSaved={onRuleSaved}
                        onDeleted={onRuleDeleted}
                        usage={usage}
                      />
                      <Toast message={toast.message} />
                    </main>
                    <MusicPlayer
                      tracks={music.tracks}
                      activeWorld={activeWorld}
                      currentTrack={tracks.current}
                      onSelectTrack={tracks.select}
                      loadError={errors.music}
                      worlds={worldNames}
                      warnings={music.warnings}
                      onNewTrack={() => tracks.create(activeWorld || null)}
                      onEditTrack={tracks.edit}
                      onPlayingChange={tracks.onPlayingChange}
                    />
                    <NamesDrawerSlot
                      timers={timers}
                      open={drawer === "names"}
                      onClose={closeDrawer}
                    />
                    {drawer === "translations" && (
                      <TranslationsDrawer
                        report={data.translations}
                        error={errors.translations}
                        onClose={closeDrawer}
                      />
                    )}
                    {drawer === "warnings" && (
                      <WarningsDrawer
                        warnings={warnings}
                        onClose={closeDrawer}
                      />
                    )}
                    {rulesOpen && (
                      <RulesDrawer
                        ref={rulesDrawer}
                        key={drawerKey}
                        focus={drawerFocus}
                        rules={ruleCats}
                        criticalInjuries={rules.criticalInjuries}
                        ruleLookup={markupLookup}
                        error={errors.rules}
                        onClose={closeDrawer}
                        onOpenEditor={ruleEditor.open}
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
              </UnsavedChangesContext>
            </ToastContext>
          </GoToTalentsContext>
        </GoToRulesContext>
      </PopoverTreeProvider>
    </OverlayStackContext>
  );
}
