import type { AdversaryType, NpcRecord } from "@dm-display/shared";

export type NpcCardProps = { npc: NpcRecord; showWorld?: boolean };

const CARD_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/80 text-slate-100";
const BTN_CLS =
  "flex min-w-0 flex-1 items-center justify-between gap-3 text-left focus:outline-none";
const BADGE_BASE = "rounded border px-1.5 py-0.5 text-xs font-medium";
const TYPE_BADGE: Record<AdversaryType, readonly [string, string]> = {
  minion: ["Minion", "border-slate-700 bg-slate-800 text-slate-200"],
  rival: ["Rival", "border-sky-800/70 bg-sky-950/80 text-sky-300"],
  nemesis: ["Nemesis", "border-rose-800/70 bg-rose-950/80 text-rose-300"],
};

const WORLD_CLS = `${BADGE_BASE} border-amber-800/60 bg-amber-950/60 text-amber-200`;
const PORTRAIT_CLS =
  "h-12 w-12 shrink-0 rounded-md border border-slate-700 object-cover";

export function NpcCard({ npc, showWorld = false }: NpcCardProps) {
  const [typeLabel, typeCls] = TYPE_BADGE[npc.type];
  const portraitUrl = npc.portrait
    ? `/api/worlds/${encodeURIComponent(npc.world)}/assets/${encodeURIComponent(npc.portrait)}`
    : null;
  return (
    <article className={CARD_CLS}>
      <div className="flex items-center gap-3 p-3">
        {portraitUrl && (
          <img
            src={portraitUrl}
            alt={`${npc.name} portrait`}
            className={PORTRAIT_CLS}
          />
        )}
        <button type="button" aria-label={npc.name} className={BTN_CLS}>
          <span className="min-w-0 flex-1 space-y-1">
            <span className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold">{npc.name}</h3>
              <span className={`${BADGE_BASE} ${typeCls}`}>{typeLabel}</span>
              {showWorld && <span className={WORLD_CLS}>{npc.world}</span>}
            </span>
            <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-300">
              <span>Soak {npc.soak}</span>
              <span>Wounds {npc.woundThreshold}</span>
              {npc.strainThreshold !== undefined && (
                <span>Strain {npc.strainThreshold}</span>
              )}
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
