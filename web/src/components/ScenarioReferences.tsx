import type { NpcRecord } from "@dm-display/shared";
import { useEffect, useRef, useState } from "react";
import {
  useNpcAddToCombat,
  type NpcAddControl,
} from "../hooks/useNpcAddToCombat";
import { useCatalog } from "../i18n/useCatalog";
import { npcName } from "../utils/npcDisplay";
import type { Illustration } from "../utils/illustrationScope";
import { portraitUrl } from "../utils/portraitUrl";
import type { Timers } from "../utils/timers";
import type { RuleLookup } from "../utils/ruleLookup";
import { HIGHLIGHT_MS } from "../utils/scenarioReferences";
import { IllustrationZoom } from "./IllustrationZoom";
import { NpcAddForm } from "./NpcAddForm";
import { NpcPortrait } from "./NpcPortrait";
import { NpcSheet } from "./NpcSheet";
import { NpcStatsLine } from "./NpcStatsLine";
import { ScenarioIllustrationEntry } from "./ScenarioIllustrationEntry";
import { Tag } from "./ui/Tag";

/** A request to reach one entry; `seq` makes a repeated click count again. */
export type ReferenceFocus = { id: string; seq: number };

export type ScenarioReferencesProps = {
  /** The Scenario's World, or `ALL_WORLDS`. */
  world: string;
  npcs: readonly NpcRecord[];
  /** Cited Illustrations, in order of first mention. */
  illustrations: readonly Illustration[];
  ruleLookup: RuleLookup;
  focus: ReferenceFocus | null;
  /** Adds `count` of the NPC to the Combat Page. */
  onAddToCombat: (npc: NpcRecord, count: number) => void;
  onPortraitClick: (src: string) => void;
  /** Scrolls the body to the first mention of an NPC or an Illustration. */
  onMention: (id: string) => void;
  /** The clock for the highlight; owned by the shell. */
  timers: Timers;
};

const ENTRY_CLS =
  "flex flex-col gap-2 rounded-md border border-divider p-2 transition-colors";
const HIGHLIGHT_CLS = "border-accent bg-accent-100";

function Thumb({
  npc,
  name,
  zoom,
}: {
  npc: NpcRecord;
  name: string;
  zoom: (src: string) => void;
}) {
  const { tx } = useCatalog();
  const [failed, setFailed] = useState(false);
  const src = portraitUrl(npc);
  const frame =
    "grid h-[50px] w-10 shrink-0 place-items-center overflow-hidden rounded bg-neutral-100 font-heading text-[15px] font-semibold text-neutral-700";
  if (!src || failed)
    return (
      <div className={frame} aria-hidden="true">
        {name.trim().charAt(0).toUpperCase()}
      </div>
    );
  return (
    <button
      type="button"
      aria-label={tx.portrait.zoom(name)}
      onClick={() => zoom(src)}
      className={`${frame} cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
    >
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className="size-full object-cover"
      />
    </button>
  );
}

/** The expanded entry: the PNJ header and the shared sheet, narrow layout. */
function NpcCard(p: {
  npc: NpcRecord;
  name: string;
  addControl: NpcAddControl;
  ruleLookup: RuleLookup;
  onPortraitClick: (src: string) => void;
}) {
  return (
    <div className="@container space-y-3 border-t border-divider pt-2.5">
      <div className="flex items-start gap-2.5">
        <NpcPortrait
          npc={p.npc}
          name={p.name}
          size="reference"
          onPortraitClick={p.onPortraitClick}
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <NpcStatsLine npc={p.npc} />
          <NpcAddForm name={p.name} control={p.addControl} variant="sheet" />
        </div>
      </div>
      <NpcSheet npc={p.npc} ruleLookup={p.ruleLookup} />
    </div>
  );
}

function NpcEntry(p: {
  npc: NpcRecord;
  highlighted: boolean;
  expanded: boolean;
  addControl: NpcAddControl;
  ruleLookup: RuleLookup;
  onToggle: (npcId: string) => void;
  onPortraitClick: (src: string) => void;
  onMention: (npcId: string) => void;
}) {
  const { tx, language } = useCatalog();
  const { npc } = p;
  const name = npcName(npc, language);
  return (
    <li
      data-npc-entry={npc.id}
      className={`${ENTRY_CLS} ${p.highlighted ? HIGHLIGHT_CLS : ""}`}
    >
      <div className="flex items-center gap-2.5">
        <Thumb npc={npc} name={name.text} zoom={p.onPortraitClick} />
        <button
          type="button"
          aria-expanded={p.expanded}
          onClick={() => p.onToggle(npc.id)}
          className="flex min-w-0 flex-1 cursor-pointer flex-col items-start gap-1 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span
            lang={name.lang}
            className="font-heading text-base leading-tight"
          >
            {name.text}
          </span>
          <Tag variant="neutral" compact>
            {tx.adversaryTypes[npc.type]}
          </Tag>
        </button>
        <button
          type="button"
          aria-label={tx.scenario.references.mentionOf(name.text)}
          onClick={() => p.onMention(npc.id)}
          className="shrink-0 cursor-pointer rounded text-xs text-accent underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {tx.scenario.references.mention}
        </button>
      </div>
      {p.expanded && (
        <NpcCard
          npc={npc}
          name={name.text}
          addControl={p.addControl}
          ruleLookup={p.ruleLookup}
          onPortraitClick={p.onPortraitClick}
        />
      )}
    </li>
  );
}

/** The References column's content: the NPCs the Scenario cites. */
export function ScenarioReferences(p: ScenarioReferencesProps) {
  const { tx } = useCatalog();
  const section = useRef<HTMLElement>(null);
  const [expiredSeq, setExpiredSeq] = useState<number | null>(null);
  const { focus, timers } = p;
  const addControlFor = useNpcAddToCombat(p.onAddToCombat);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState<Illustration | null>(null);
  const [seenSeq, setSeenSeq] = useState<number | null>(null);
  // A body reference click expands its entry (adjusted while rendering).
  if (focus && focus.seq !== seenSeq) {
    setSeenSeq(focus.seq);
    setExpanded(focus.id);
  }
  const toggle = (id: string) => setExpanded((cur) => (cur === id ? null : id));
  const highlighted = focus && focus.seq !== expiredSeq ? focus.id : null;
  useEffect(() => {
    if (!focus) return;
    const entry = [
      ...(section.current?.querySelectorAll(
        "[data-npc-entry],[data-illustration-entry]",
      ) ?? []),
    ].find(
      (el) =>
        el.getAttribute("data-npc-entry") === focus.id ||
        el.getAttribute("data-illustration-entry") === focus.id,
    );
    entry?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const timer = timers.setTimeout(
      () => setExpiredSeq(focus.seq),
      HIGHLIGHT_MS,
    );
    return () => timers.clearTimeout(timer);
  }, [focus, timers]);
  return (
    <section
      ref={section}
      aria-label={tx.scenario.references.title}
      className="space-y-3"
    >
      <div className="text-[10px] tracking-widest text-accent-700 uppercase">
        {tx.scenario.references.title}
      </div>
      {p.npcs.length > 0 && (
        <>
          <h3 className="text-xs font-semibold text-neutral-700">
            {tx.scenario.references.npcs}
          </h3>
          <ul className="flex flex-col gap-2">
            {p.npcs.map((npc) => (
              <NpcEntry
                key={npc.id}
                npc={npc}
                highlighted={highlighted === npc.id}
                expanded={expanded === npc.id}
                addControl={addControlFor(npc)}
                ruleLookup={p.ruleLookup}
                onToggle={toggle}
                onPortraitClick={p.onPortraitClick}
                onMention={p.onMention}
              />
            ))}
          </ul>
        </>
      )}
      {p.illustrations.length > 0 && (
        <>
          <h3 className="text-xs font-semibold text-neutral-700">
            {tx.scenario.references.illustrations}
          </h3>
          <ul className="flex flex-col gap-2">
            {p.illustrations.map((illustration) => (
              <ScenarioIllustrationEntry
                key={illustration.id}
                illustration={illustration}
                world={p.world}
                highlighted={highlighted === illustration.id}
                onZoom={setZoomed}
                onMention={p.onMention}
              />
            ))}
          </ul>
        </>
      )}
      {zoomed && (
        <IllustrationZoom
          illustration={zoomed}
          onClose={() => setZoomed(null)}
        />
      )}
    </section>
  );
}
