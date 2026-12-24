import { createReferenceResolver, type NpcRecord } from "@dm-display/shared";
import { PanelRight } from "lucide-react";
import { memo, useCallback, useMemo, useRef, useState } from "react";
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
import { findByAttribute } from "../utils/findByAttribute";
import { tocEntries } from "../utils/scenarioToc";
import * as shellPrefs from "../utils/shellPrefs";
import { SafeMarkdown } from "./SafeMarkdown";
import { ScenarioReferences, type ReferenceFocus } from "./ScenarioReferences";
import { ScenarioText } from "./ScenarioText";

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
};

/** Width from which the References column sits beside the body. */
const WIDE_QUERY = "(min-width: 1200px)";

const EMPTY_CLS = "text-neutral-700 italic";

function useReferencesColumn(hasReferences: boolean) {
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
  return useMemo(() => ({ wide, open, setOpen }), [wide, open, setOpen]);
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
}: ScenarioViewProps) {
  const { tx } = useCatalog();
  const t = tx.scenario;
  const markdown = state.kind === "ok" ? state.markdown : null;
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
  const hasReferences = cited.length + citedArt.length > 0;
  const column = useReferencesColumn(hasReferences);
  const [focus, setFocus] = useState<ReferenceFocus | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const { setOpen: setColumnOpen } = column;
  const openReference = useCallback(
    (id: string) => {
      setColumnOpen(true);
      setFocus((f) => ({ id, seq: (f?.seq ?? 0) + 1 }));
    },
    [setColumnOpen],
  );
  const scrollToMention = useCallback((id: string) => {
    const link = findByAttribute(
      body.current,
      ["data-npc-mention", "data-illustration-mention"],
      id,
    );
    link?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);
  const entries = useMemo(
    () => (markdown === null ? [] : tocEntries(markdown)),
    [markdown],
  );
  const scroll = useScenarioScroll(
    body,
    world,
    markdown !== null,
    entries,
    timers,
  );
  const { setActive } = scroll;
  const goTo = useCallback(
    (anchor: string) => {
      const heading = findByAttribute(body.current, ["data-anchor"], anchor);
      heading?.scrollIntoView({ block: "start", behavior: "smooth" });
      setActive(anchor);
    },
    [setActive],
  );
  const drawerOpen = column.open && !column.wide;
  useOverlay(drawerOpen, () => column.setOpen(false));
  const renderText = useCallback(
    (text: string) => (
      <ScenarioText
        text={text}
        ruleLookup={ruleLookup}
        resolve={resolver.resolve}
        onOpenNpc={openReference}
        onOpenIllustration={openReference}
      />
    ),
    [ruleLookup, resolver, openReference],
  );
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
  const columns =
    column.open && column.wide
      ? "grid-cols-[minmax(0,230px)_minmax(0,1fr)_336px]"
      : "grid-cols-[minmax(0,230px)_minmax(0,1fr)]";
  return (
    // The contents, the Scenario and its References each scroll on their own.
    <div className="flex min-h-0 flex-1 flex-col">
      {hasReferences && (
        <div className="flex flex-none justify-end px-6 pt-3">
          <button
            type="button"
            aria-pressed={column.open}
            onClick={() => column.setOpen(!column.open)}
            className="flex cursor-pointer items-center gap-1.5 rounded border border-divider px-2.5 py-1 text-xs hover:bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-pressed:border-accent"
          >
            <PanelRight size={14} aria-hidden="true" />
            {t.references.toggle}
          </button>
        </div>
      )}
      <div
        className={`grid ${columns} min-h-0 flex-1 grid-rows-[minmax(0,1fr)]`}
      >
        <nav
          aria-label={t.toc}
          className="flex flex-col gap-0.5 overflow-y-auto border-r border-divider px-4 pt-5 pb-6"
        >
          <div className="mb-2 text-[10px] tracking-widest text-accent-700 uppercase">
            {worldLabel}
            {" · "}
            {t.toc}
          </div>
          {entries.map((entry) => (
            <button
              key={entry.anchor}
              type="button"
              aria-current={
                entry.anchor === scroll.active ? "location" : undefined
              }
              onClick={() => goTo(entry.anchor)}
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
        <div ref={body} className="min-w-0 overflow-y-auto px-8 pt-5 pb-12">
          {state.kind === "pickWorld" && (
            <p className={EMPTY_CLS}>{t.pickWorld}</p>
          )}
          {state.kind === "absent" && (
            <p className={EMPTY_CLS}>{t.noScenario}</p>
          )}
          {state.kind === "loading" && (
            <output className={EMPTY_CLS}>{t.loading}</output>
          )}
          {state.kind === "error" && (
            <ResourceError
              message={t.unavailable(loadErrorText(tx, state.error))}
            />
          )}
          {state.kind === "ok" && (
            // The Scenario is the GM's own text: never translated.
            <SafeMarkdown
              variant="scenario"
              content={state.markdown}
              renderText={renderText}
            />
          )}
        </div>
        {column.open && column.wide && (
          <aside className="min-w-0 overflow-y-auto border-l border-divider p-4 pb-12">
            {references}
          </aside>
        )}
      </div>
      {drawerOpen && (
        <aside className="fixed inset-y-0 right-0 z-40 w-[360px] overflow-y-auto border-l border-divider bg-bg p-4 shadow-(--shadow-lg)">
          <button
            type="button"
            aria-label={t.references.close}
            onClick={() => column.setOpen(false)}
            className="mb-2 ml-auto block cursor-pointer rounded px-1 text-lg leading-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {"×"}
          </button>
          {references}
        </aside>
      )}
    </div>
  );
});
