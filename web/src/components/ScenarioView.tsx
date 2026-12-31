import {
  createReferenceResolver,
  type ApiScenarioResponse,
  type NpcRecord,
} from "@dm-display/shared";
import { Pencil, PanelRight } from "lucide-react";
import {
  memo,
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { useScenarioEditor } from "../hooks/useScenarioEditor";
import { useScenarioScroll } from "../hooks/useScenarioScroll";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useOverlay } from "../hooks/useOverlay";
import { useCatalog } from "../i18n/useCatalog";
import { loadErrorText } from "../i18n/catalog";
import { ALL_WORLDS } from "../utils/pages";
import type { RuleLookup } from "../utils/ruleLookup";
import type { ScenarioState } from "../utils/scenarioCache";
import { ResourceError } from "./ResourceError";
import type { Illustration } from "../utils/illustrationScope";
import { referencesOpen } from "../utils/scenarioReferences";
import type { Timers } from "../utils/timers";
import type { Fetch } from "../utils/apiResponse";
import { findByAttribute } from "../utils/findByAttribute";
import {
  showHeadingSource,
  tocEntries,
  type TocEntry,
} from "../utils/scenarioToc";
import * as shellPrefs from "../utils/shellPrefs";
import { Button } from "./ui/Button";
import { MarkdownReader } from "./MarkdownReader";
import { ScenarioEditor } from "./ScenarioEditor";
import { ScenarioReferences, type ReferenceFocus } from "./ScenarioReferences";
import { useScenarioReferences } from "./scenarioReference";

export type ScenarioViewProps = {
  /** The selected World, or `ALL_WORLDS`. */
  world: string;
  state: ScenarioState;
  ruleLookup: RuleLookup;
  /** Every loaded NPC: the Scenario cites those of its own World. */
  npcs: readonly NpcRecord[];
  /** The Illustration catalog; `null` until it has loaded. */
  illustrations: readonly Illustration[] | null;
  onPortraitClick: (src: string) => void;
  /** Adds `count` of the NPC to the Combat Page. */
  onAddToCombat: (npc: NpcRecord, count: number) => void;
  /** The clock for the highlight of a reached reference; owned by the shell. */
  timers: Timers;
  /** False while the Page is hidden. */
  active: boolean;
  /** The Scenario was written: `data` is what to show of it. */
  onSaved: (world: string, data: ApiScenarioResponse) => void;
  fetchFn?: Fetch;
};

/** Width from which the References column sits beside the body. */
const WIDE_QUERY = "(min-width: 1200px)";

const EMPTY_CLS = "text-neutral-700 italic";

/** The columns beside the contents: the editor, the text, the References. */
function gridColumns(editing: boolean, wide: boolean, references: boolean) {
  if (editing)
    return wide
      ? "grid-cols-[minmax(150px,210px)_minmax(0,1fr)_minmax(0,1fr)]"
      : "grid-cols-[minmax(0,1fr)_minmax(0,1fr)]";
  return references
    ? "grid-cols-[minmax(0,230px)_minmax(0,1fr)_336px]"
    : "grid-cols-[minmax(0,230px)_minmax(0,1fr)]";
}

function useReferencesColumn(hasReferences: boolean, editing: boolean) {
  const wide = useMediaQuery(WIDE_QUERY, true);
  const [stored, setStored] = useState(shellPrefs.loadReferences);
  const [narrowOpen, setNarrowOpen] = useState(false);
  const open = hasReferences && referencesOpen(stored, wide, narrowOpen);
  const setOpen = useCallback(
    (next: boolean) => {
      if (wide) {
        setStored(next);
        shellPrefs.saveReferences(next);
      } else setNarrowOpen(next);
    },
    [wide],
  );
  // Hidden while editing (canvas), its stored choice kept.
  const shown = open && !editing;
  // Still drawn while editing, but it must not flip what is hidden.
  const toggle = () => {
    if (!editing) setOpen(!open);
  };
  return {
    wide,
    setOpen,
    toggle,
    shown,
    beside: shown && wide,
    drawer: shown && !wide,
  };
}

const NO_ILLUSTRATIONS: readonly Illustration[] = [];

type ScenarioStatusProps = {
  state: ScenarioState;
  /** Opens the editor to create the Scenario; null while it is open. */
  onCreate: ((newText: string) => void) | null;
};

/** What the reading column says while it has no text. */
function ScenarioStatus({ state, onCreate }: ScenarioStatusProps) {
  const { tx } = useCatalog();
  const t = tx.scenario;
  if (state.kind === "pickWorld")
    return <p className={EMPTY_CLS}>{t.pickWorld}</p>;
  if (state.kind === "absent")
    return (
      <>
        <p className={`${EMPTY_CLS} mb-4`}>{t.noScenario}</p>
        {onCreate && (
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => onCreate(t.template)}>
              {t.fromTemplate}
            </Button>
            <Button variant="secondary" onClick={() => onCreate("")}>
              {t.blank}
            </Button>
          </div>
        )}
      </>
    );
  if (state.kind === "loading")
    return <output className={EMPTY_CLS}>{t.loading}</output>;
  if (state.kind === "error")
    return (
      <ResourceError message={t.unavailable(loadErrorText(tx, state.error))} />
    );
  return null;
}

type ScenarioContentsProps = {
  worldLabel: string;
  entries: readonly TocEntry[];
  /** The anchor of the section being read. */
  active: string | null;
  onGoTo: (anchor: string) => void;
  /** Null when there is no Scenario to edit, or it is being edited. */
  onEdit: (() => void) | null;
  hidden: boolean;
};

/** The table of contents, under the button that opens the editor. */
function ScenarioContents(p: ScenarioContentsProps) {
  const { tx } = useCatalog();
  const t = tx.scenario;
  return (
    <nav
      aria-label={t.toc}
      className={`${p.hidden ? "hidden" : "flex"} flex-col gap-0.5 overflow-y-auto border-r border-divider px-4 pt-5 pb-6`}
    >
      <div className="mb-2 text-[10px] tracking-widest text-accent-700 uppercase">
        {p.worldLabel}
        {" · "}
        {t.toc}
      </div>
      {p.onEdit && (
        <Button
          variant="secondary"
          icon={Pencil}
          // The canvas's small button.
          className="-mt-0.5 mb-2.5 gap-[5px] self-start px-[9px] py-[3px] text-[12.5px]"
          onClick={p.onEdit}
        >
          {t.edit}
        </Button>
      )}
      {p.entries.map((entry) => (
        <button
          key={entry.anchor}
          type="button"
          aria-current={entry.anchor === p.active ? "location" : undefined}
          onClick={() => p.onGoTo(entry.anchor)}
          className={`cursor-pointer border-0 bg-transparent py-1 text-left leading-snug underline-offset-4 decoration-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-[current]:text-accent-800 aria-[current]:underline ${
            entry.level === 3
              ? "pl-3.5 text-[13px] text-neutral-700"
              : "text-[14.5px] text-text"
          }`}
        >
          {entry.text}
        </button>
      ))}
    </nav>
  );
}

/** What the text shown cites, and the resolver of its References. */
function useCitations(
  markdown: string | null,
  ruleLookup: RuleLookup,
  world: string,
  npcs: readonly NpcRecord[],
  illustrations: readonly Illustration[] | null,
) {
  // Until the Illustration catalog loads none resolves: plain text, no section.
  const resolver = useMemo(
    () =>
      createReferenceResolver({
        ...ruleLookup.sources,
        npcs: { world, all: npcs },
        illustrations: illustrations ?? [],
      }),
    [ruleLookup, world, npcs, illustrations],
  );
  const cited = useMemo(
    () => (markdown === null ? [] : resolver.cited(markdown, "npcs")),
    [markdown, resolver],
  );
  const citedArt = useMemo(
    () => (markdown === null ? [] : resolver.cited(markdown, "illustrations")),
    [markdown, resolver],
  );
  return { resolver, cited, citedArt };
}

/** The headings of the text shown, the one being read, and going to one. */
function useScenarioContents(
  body: RefObject<HTMLDivElement | null>,
  editorColumn: RefObject<HTMLDivElement | null>,
  world: string,
  markdown: string | null,
  timers: Timers,
) {
  const entries = useMemo(
    () => (markdown === null ? [] : tocEntries(markdown)),
    [markdown],
  );
  const { active, setActive } = useScenarioScroll(
    body,
    world,
    markdown !== null,
    entries,
    timers,
  );
  const onGoTo = useCallback(
    (anchor: string) => {
      const area = editorColumn.current?.querySelector("textarea");
      if (area) showHeadingSource(area, anchor);
      const heading = findByAttribute(body.current, ["data-anchor"], anchor);
      heading?.scrollIntoView({ block: "start", behavior: "smooth" });
      setActive(anchor);
    },
    [body, editorColumn, setActive],
  );
  return { entries, active, onGoTo };
}

function ReferencesToggle({
  pressed,
  onClick,
}: {
  pressed: boolean;
  onClick: () => void;
}) {
  const { tx } = useCatalog();
  return (
    <div className="flex flex-none justify-end px-6 pt-3">
      <button
        type="button"
        aria-pressed={pressed}
        onClick={onClick}
        className="flex cursor-pointer items-center gap-1.5 rounded border border-divider px-2.5 py-1 text-xs hover:bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-pressed:border-accent"
      >
        <PanelRight size={14} aria-hidden="true" />
        {tx.scenario.references.toggle}
      </button>
    </div>
  );
}

/** The References over the Scenario, on a narrow window. */
function ReferencesDrawer({
  onClose,
  children,
}: {
  onClose: () => void;
  children: ReactNode;
}) {
  const { tx } = useCatalog();
  return (
    <aside className="fixed inset-y-0 right-0 z-40 w-[360px] overflow-y-auto border-l border-divider bg-bg p-4 shadow-(--shadow-lg)">
      <button
        type="button"
        aria-label={tx.scenario.references.close}
        onClick={onClose}
        className="mb-2 ml-auto block cursor-pointer rounded px-1 text-lg leading-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {"×"}
      </button>
      {children}
    </aside>
  );
}

/** The Scenario Page: its table of contents, the Scenario, its References. */
export const ScenarioView = memo(function ScenarioView({
  world,
  state,
  ruleLookup,
  npcs,
  illustrations,
  onPortraitClick,
  onAddToCombat,
  timers,
  active,
  onSaved,
  fetchFn,
}: ScenarioViewProps) {
  const { tx } = useCatalog();
  const session = useScenarioEditor(world, onSaved, fetchFn);
  const editing = session.open;
  const saved = state.kind === "ok" ? state.markdown : null;
  // While editing, everything but the References column shows the draft.
  const markdown = session.draft ?? saved;
  const editorColumn = useRef<HTMLDivElement>(null);
  const { resolver, cited, citedArt } = useCitations(
    markdown,
    ruleLookup,
    world,
    npcs,
    illustrations,
  );
  const hasReferences = cited.length + citedArt.length > 0;
  const column = useReferencesColumn(hasReferences, editing);
  const [focus, setFocus] = useState<ReferenceFocus | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const { setOpen: setColumnOpen } = column;
  const openReference = useCallback(
    (id: string) => {
      if (editing) return;
      setColumnOpen(true);
      setFocus((f) => ({ id, seq: (f?.seq ?? 0) + 1 }));
    },
    [setColumnOpen, editing],
  );
  const scrollToMention = useCallback((id: string) => {
    const link = findByAttribute(
      body.current,
      ["data-npc-mention", "data-illustration-mention"],
      id,
    );
    link?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);
  const contents = useScenarioContents(
    body,
    editorColumn,
    world,
    markdown,
    timers,
  );
  useOverlay(column.drawer, () => column.setOpen(false));
  const renderReference = useScenarioReferences({
    ruleLookup,
    resolve: resolver.resolve,
    onOpenNpc: openReference,
    onOpenIllustration: openReference,
  });
  const worldLabel = world === ALL_WORLDS ? tx.shell.allWorlds : world;
  const references = (
    <ScenarioReferences
      world={world}
      npcs={cited}
      illustrations={citedArt}
      ruleLookup={ruleLookup}
      focus={focus}
      onAddToCombat={onAddToCombat}
      onPortraitClick={onPortraitClick}
      onMention={scrollToMention}
      timers={timers}
    />
  );
  const columns = gridColumns(editing, column.wide, column.beside);
  return (
    // The contents, the Scenario and its References each scroll on their own.
    <div className="flex min-h-0 flex-1 flex-col">
      {hasReferences && (
        <ReferencesToggle pressed={column.shown} onClick={column.toggle} />
      )}
      <div
        className={`grid ${columns} min-h-0 flex-1 grid-rows-[minmax(0,1fr)]`}
      >
        <ScenarioContents
          worldLabel={worldLabel}
          {...contents}
          onEdit={
            state.kind === "ok" && !editing ? () => session.start("") : null
          }
          hidden={editing && !column.wide}
        />
        {editing && (
          <ScenarioEditor
            world={world}
            session={session}
            active={active}
            ruleLookup={ruleLookup}
            npcs={npcs}
            illustrations={illustrations ?? NO_ILLUSTRATIONS}
            column={editorColumn}
            reading={body}
          />
        )}
        <div ref={body} className="min-w-0 overflow-y-auto px-8 pt-5 pb-12">
          {markdown === null ? (
            <ScenarioStatus
              state={state}
              onCreate={editing ? null : session.start}
            />
          ) : (
            // The Scenario is the GM's own text: never translated.
            <MarkdownReader
              variant="scenario"
              content={markdown}
              renderReference={renderReference}
              markUnresolved={editing}
            />
          )}
        </div>
        {column.beside && (
          <aside className="min-w-0 overflow-y-auto border-l border-divider p-4 pb-12">
            {references}
          </aside>
        )}
      </div>
      {column.drawer && (
        <ReferencesDrawer onClose={() => column.setOpen(false)}>
          {references}
        </ReferencesDrawer>
      )}
    </div>
  );
});
