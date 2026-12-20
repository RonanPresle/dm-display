import { SkipForward, X } from "lucide-react";
import { useCatalog } from "../i18n/useCatalog";
import type { CombatDispatch, CombatView } from "../utils/combat";
import {
  combatantTitle,
  type Combatant,
  type InitiativeSlot,
  type SlotSide,
} from "../utils/combatState";
import { tokenStyle } from "./tokenColors";
import { Button } from "./ui/Button";

/** The part of the Combat view the initiative track reads. */
export type InitiativeView = Pick<
  CombatView,
  "slots" | "currentSlot" | "round" | "combatants" | "playableIds"
>;

export type InitiativePanelProps = {
  view: InitiativeView;
  dispatch: CombatDispatch;
};

/* Canvas tags: PJ neutral, PNJ accent. */
const SIDE_TAG: Record<SlotSide, string> = {
  pc: "bg-neutral-100 text-neutral-800",
  npc: "bg-accent-100 text-accent-800",
};
const ROW =
  "grid grid-cols-[10px_14px_40px_minmax(0,1fr)_18px] items-center gap-1.5 border-b border-divider px-0.5 py-1";
const H6 =
  "mb-1.5 font-heading text-[13px] tracking-[0.08em] text-neutral-700 uppercase";
const SMALL = "px-2.5 py-1 text-[13px]";

function TokenButton(props: {
  combatant: Combatant;
  label: string;
  onClick: () => void;
}) {
  const { combatant } = props;
  return (
    <button
      type="button"
      aria-label={props.label}
      title={props.label}
      onClick={props.onClick}
      data-color={combatant.color ?? undefined}
      style={tokenStyle(combatant.color)}
      className="grid size-[22px] cursor-pointer place-items-center rounded-full p-0 text-[11px] font-bold tabular-nums"
    >
      {combatant.token}
    </button>
  );
}

function RoundHeader(props: { round: number; current: string }) {
  const { tx } = useCatalog();
  const t = tx.combat.initiative;
  return (
    <div className="flex items-end gap-3.5">
      <h2 aria-label={t.round(props.round)} className="m-0">
        <span className="block font-body text-[10px] font-normal tracking-widest text-accent-700 uppercase">
          {t.roundLabel}
        </span>
        <span className="block font-heading text-[56px] leading-[0.9] font-normal tabular-nums">
          {props.round}
        </span>
      </h2>
      <p className="m-0 min-w-0 pb-[3px]">
        <span className="block text-[11px] text-neutral-700">{t.turnOf}</span>{" "}
        <strong className="block truncate font-heading text-xl leading-[1.15] font-semibold">
          {props.current}
        </strong>
      </p>
    </div>
  );
}

export function InitiativePanel({ view, dispatch }: InitiativePanelProps) {
  const { tx, language } = useCatalog();
  const t = tx.combat.initiative;
  const sideLabel = (side: SlotSide) => (side === "pc" ? t.pc : t.npc);
  const current = view.slots[view.currentSlot];
  const currentLabel = !current
    ? t.nobody
    : current.side === "npc" && current.combatantId === null
      ? `${t.npc} · ${t.whoPlays}`
      : sideLabel(current.side);
  const titleOf = (c: Combatant) => combatantTitle(c, language);
  const byId = (id: string | null) => view.combatants.find((c) => c.id === id);
  const candidates = view.combatants.filter((c) => view.playableIds.has(c.id));
  const tokensOf = (slot: InitiativeSlot, i: number) => {
    const filler = byId(slot.combatantId);
    if (filler)
      return (
        <TokenButton
          combatant={filler}
          label={t.undo(titleOf(filler), i + 1)}
          onClick={() => dispatch({ type: "undo", slotId: slot.id })}
        />
      );
    if (i !== view.currentSlot || slot.side !== "npc") return null;
    if (candidates.length === 0)
      return <span className="text-xs text-neutral-600">{t.nobody}</span>;
    return (
      <fieldset
        aria-label={t.candidates}
        className="m-0 flex flex-wrap gap-1 border-0 p-0"
      >
        {candidates.map((c) => (
          <TokenButton
            key={c.id}
            combatant={c}
            label={t.play(titleOf(c))}
            onClick={() => dispatch({ type: "fill", combatantId: c.id })}
          />
        ))}
      </fieldset>
    );
  };
  return (
    <section aria-label={t.title} className="flex flex-col gap-3.5">
      <RoundHeader round={view.round} current={currentLabel} />
      <div className="flex flex-wrap gap-1.5">
        <Button
          variant="primary"
          className="flex-auto px-3 py-2 whitespace-nowrap"
          onClick={() => dispatch({ type: "next" })}
        >
          {t.next}
          <SkipForward aria-hidden="true" size={14} strokeWidth={1.5} />
        </Button>
        <Button
          variant="secondary"
          className="px-2.5 py-2"
          onClick={() => dispatch({ type: "reset" })}
        >
          {t.reset}
        </Button>
      </div>
      <div>
        <h3 className={H6}>{t.title}</h3>
        <ol aria-label={t.slots} className="m-0 border-t border-divider p-0">
          {view.slots.map((slot, i) => {
            const isCurrent = i === view.currentSlot;
            return (
              <li
                key={slot.id}
                aria-current={isCurrent ? "step" : undefined}
                className={`${ROW} ${isCurrent ? "bg-accent/10" : ""} ${i < view.currentSlot ? "opacity-55" : ""}`}
              >
                <span aria-hidden="true" className="text-xs text-accent">
                  {isCurrent ? "▸" : ""}
                </span>
                <span className="text-xs text-neutral-700 tabular-nums">
                  {i + 1}
                </span>
                <button
                  type="button"
                  className={`inline-flex cursor-pointer justify-center rounded-[calc(var(--radius-md)*0.75)] border-0 py-0.5 text-[11px] tracking-[0.02em] ${SIDE_TAG[slot.side]}`}
                  aria-label={t.switchSide(
                    i + 1,
                    sideLabel(slot.side === "pc" ? "npc" : "pc"),
                  )}
                  onClick={() => dispatch({ type: "switchSlot", id: slot.id })}
                >
                  {sideLabel(slot.side)}
                </button>
                <div className="flex min-h-7 min-w-0 flex-wrap items-center gap-1">
                  {tokensOf(slot, i)}
                </div>
                <button
                  type="button"
                  className="flex cursor-pointer justify-center border-0 bg-transparent p-0.5 text-neutral-600 hover:text-text"
                  aria-label={t.removeSlot(i + 1)}
                  onClick={() => dispatch({ type: "removeSlot", id: slot.id })}
                >
                  <X aria-hidden="true" size={13} strokeWidth={1.5} />
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-2 flex gap-1.5">
          <Button
            variant="secondary"
            className={SMALL}
            onClick={() => dispatch({ type: "addSlot", side: "pc" })}
          >
            {t.addPc}
          </Button>
          <Button
            variant="secondary"
            className={SMALL}
            onClick={() => dispatch({ type: "addSlot", side: "npc" })}
          >
            {t.addNpc}
          </Button>
        </div>
      </div>
    </section>
  );
}
