import { useCatalog } from "../i18n/useCatalog";
import {
  combatantTitle,
  type Combatant,
  type InitiativeSlot,
  type SlotSide,
} from "../utils/combatState";

export type InitiativeProps = {
  slots: InitiativeSlot[];
  currentSlot: number;
  round: number;
  onAddSlot: (side: SlotSide) => void;
  onSwitchSlot: (id: string) => void;
  onRemoveSlot: (id: string) => void;
  combatants: Combatant[];
  /** Ids of the Combatants that can fill the current slot. */
  playableIds: string[];
  onFill: (combatantId: string) => void;
  onUndo: (slotId: string) => void;
  onNext: () => void;
  onReset: () => void;
};

const BTN =
  "rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-slate-100";
const BTN_PRIMARY =
  "rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white hover:opacity-90";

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
      onClick={props.onClick}
      data-color={combatant.color ?? undefined}
      className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-400 text-[11px] font-semibold text-slate-100 hover:border-amber-400"
    >
      {combatant.token}
    </button>
  );
}

export function InitiativePanel(props: InitiativeProps) {
  const { tx, language } = useCatalog();
  const t = tx.combat.initiative;
  const sideLabel = (side: SlotSide) => (side === "pc" ? t.pc : t.npc);
  const current = props.slots[props.currentSlot];
  const titleOf = (c: Combatant) => combatantTitle(c, language);
  const byId = (id: string | null) => props.combatants.find((c) => c.id === id);
  const candidates = props.combatants.filter((c) =>
    props.playableIds.includes(c.id),
  );
  return (
    <section aria-label={t.title} className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-100">
          {t.round(props.round)}
        </h2>
        <p className="text-xs text-slate-300">
          {t.turnOf}{" "}
          <strong>{current ? sideLabel(current.side) : t.nobody}</strong>
          {current?.side === "npc" && current.combatantId === null && (
            <>{` · ${t.whoPlays}`}</>
          )}
        </p>
      </div>
      <div className="flex gap-2">
        <button type="button" className={BTN_PRIMARY} onClick={props.onNext}>
          {t.next}
        </button>
        <button type="button" className={BTN} onClick={props.onReset}>
          {t.reset}
        </button>
      </div>
      <ol aria-label={t.slots} className="space-y-1">
        {props.slots.map((slot, i) => (
          <li
            key={slot.id}
            aria-current={i === props.currentSlot ? "step" : undefined}
            className={`flex items-center gap-2 rounded-md border px-2 py-1 text-xs ${
              i === props.currentSlot
                ? "border-accent bg-slate-800"
                : "border-slate-800"
            } ${i < props.currentSlot ? "opacity-50" : ""}`}
          >
            <span className="w-5 text-slate-400">{i + 1}</span>
            <button
              type="button"
              className={BTN}
              aria-label={t.switchSide(
                i + 1,
                sideLabel(slot.side === "pc" ? "npc" : "pc"),
              )}
              onClick={() => props.onSwitchSlot(slot.id)}
            >
              {sideLabel(slot.side)}
            </button>
            {(() => {
              const filler = byId(slot.combatantId);
              if (filler) {
                return (
                  <TokenButton
                    combatant={filler}
                    label={t.undo(titleOf(filler), i + 1)}
                    onClick={() => props.onUndo(slot.id)}
                  />
                );
              }
              if (i !== props.currentSlot || candidates.length === 0) {
                return null;
              }
              return (
                <fieldset
                  aria-label={t.candidates}
                  className="flex flex-wrap gap-1 border-0 p-0"
                >
                  {candidates.map((c) => (
                    <TokenButton
                      key={c.id}
                      combatant={c}
                      label={t.play(titleOf(c))}
                      onClick={() => props.onFill(c.id)}
                    />
                  ))}
                </fieldset>
              );
            })()}
            <button
              type="button"
              className="ml-auto text-slate-400 hover:text-rose-300"
              aria-label={t.removeSlot(i + 1)}
              onClick={() => props.onRemoveSlot(slot.id)}
            >
              {"✕"}
            </button>
          </li>
        ))}
      </ol>
      <div className="flex gap-2">
        <button
          type="button"
          className={BTN}
          onClick={() => props.onAddSlot("pc")}
        >
          {t.addPc}
        </button>
        <button
          type="button"
          className={BTN}
          onClick={() => props.onAddSlot("npc")}
        >
          {t.addNpc}
        </button>
      </div>
    </section>
  );
}
