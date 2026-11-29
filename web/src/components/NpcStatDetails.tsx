import type { Npc } from "@dm-display/shared";

export type NpcStatDetailsProps = { npc: Npc };

const CHARACTERISTICS: readonly (readonly [
  keyof Npc["characteristics"],
  string,
])[] = [
  ["brawn", "Brawn"],
  ["agility", "Agility"],
  ["intellect", "Intellect"],
  ["cunning", "Cunning"],
  ["willpower", "Willpower"],
  ["presence", "Presence"],
];

export function NpcStatDetails({ npc }: NpcStatDetailsProps) {
  return (
    <div className="space-y-3 text-sm text-slate-200">
      <dl
        aria-label="Characteristics"
        className="grid grid-cols-3 gap-2 sm:grid-cols-6"
      >
        {CHARACTERISTICS.map(([key, label]) => (
          <div
            key={key}
            className="rounded-md border border-slate-800 bg-slate-950/70 px-2 py-1.5 text-center"
          >
            <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              {label}
            </dt>
            <dd className="text-base font-semibold text-slate-100">
              {npc.characteristics[key]}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
