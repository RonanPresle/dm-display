import type { NpcRecord } from "@dm-display/shared";
import { useEffect, useRef, useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { npcName } from "../utils/npcDisplay";
import { portraitUrl } from "../utils/portraitUrl";
import { HIGHLIGHT_MS } from "../utils/scenarioReferences";
import { Tag } from "./ui/Tag";

/** A request to reach one entry; `seq` makes a repeated click count again. */
export type ReferenceFocus = { id: string; seq: number };

export type ScenarioReferencesProps = {
  npcs: readonly NpcRecord[];
  focus: ReferenceFocus | null;
  onPortraitClick: (src: string) => void;
  /** Scrolls the body to the NPC's first mention. */
  onMention: (npcId: string) => void;
};

const ENTRY_CLS =
  "flex items-center gap-2.5 rounded-md border border-divider p-2 transition-colors";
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
    "grid size-12 shrink-0 place-items-center overflow-hidden rounded bg-neutral-100 font-heading text-lg text-neutral-700";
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

function NpcEntry(p: {
  npc: NpcRecord;
  highlighted: boolean;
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
      <Thumb npc={npc} name={name.text} zoom={p.onPortraitClick} />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span lang={name.lang} className="font-heading text-base leading-tight">
          {name.text}
        </span>
        <Tag variant="neutral" compact>
          {tx.adversaryTypes[npc.type]}
        </Tag>
      </div>
      <button
        type="button"
        aria-label={tx.scenario.references.mentionOf(name.text)}
        onClick={() => p.onMention(npc.id)}
        className="shrink-0 cursor-pointer rounded text-[11px] text-accent underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {tx.scenario.references.mention}
      </button>
    </li>
  );
}

/** The References column's content: the NPCs the Scenario cites. */
export function ScenarioReferences(p: ScenarioReferencesProps) {
  const { tx } = useCatalog();
  const list = useRef<HTMLUListElement>(null);
  const [expiredSeq, setExpiredSeq] = useState<number | null>(null);
  const { focus } = p;
  const highlighted = focus && focus.seq !== expiredSeq ? focus.id : null;
  useEffect(() => {
    if (!focus) return;
    const entry = [...(list.current?.children ?? [])].find(
      (el) => el.getAttribute("data-npc-entry") === focus.id,
    );
    entry?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const timer = setTimeout(() => setExpiredSeq(focus.seq), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [focus]);
  return (
    <section aria-label={tx.scenario.references.title} className="space-y-2">
      <h3 className="text-[10px] tracking-widest text-accent-700 uppercase">
        {tx.scenario.references.npcs}
      </h3>
      <ul ref={list} className="flex flex-col gap-2">
        {p.npcs.map((npc) => (
          <NpcEntry
            key={npc.id}
            npc={npc}
            highlighted={highlighted === npc.id}
            onPortraitClick={p.onPortraitClick}
            onMention={p.onMention}
          />
        ))}
      </ul>
    </section>
  );
}
