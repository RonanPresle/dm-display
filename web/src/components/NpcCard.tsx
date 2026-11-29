import type { NpcRecord } from "@dm-display/shared";

export type NpcCardProps = { npc: NpcRecord; showWorld?: boolean };

const CARD_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/80 text-slate-100";
const BTN_CLS =
  "flex min-w-0 flex-1 items-center justify-between gap-3 text-left focus:outline-none";

export function NpcCard({ npc }: NpcCardProps) {
  return (
    <article className={CARD_CLS}>
      <div className="flex items-center gap-3 p-3">
        <button type="button" aria-label={npc.name} className={BTN_CLS}>
          <span className="min-w-0 flex-1 space-y-1">
            <span className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold">{npc.name}</h3>
            </span>
            <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-300">
              <span>Soak {npc.soak}</span>
              <span>Wounds {npc.woundThreshold}</span>
              <span>
                Defense {npc.defense.melee}/{npc.defense.ranged}
              </span>
            </span>
          </span>
        </button>
      </div>
    </article>
  );
}
