import type { Npc } from "@dm-display/shared";

export type NpcStatDetailsProps = { npc: Npc };

const STATS = [
  ["brawn", "Brawn"],
  ["agility", "Agility"],
  ["intellect", "Intellect"],
  ["cunning", "Cunning"],
  ["willpower", "Willpower"],
  ["presence", "Presence"],
] as const;

const H4 = "text-xs font-semibold uppercase tracking-wide text-slate-400";
const STAT_BOX =
  "rounded-md border border-slate-800 bg-slate-950/70 px-2 py-1.5 text-center";
const DT_CLS = "text-[11px] font-medium uppercase tracking-wide text-slate-400";
const DD_CLS = "text-base font-semibold text-slate-100";
const WPN_CLS = "rounded border border-slate-800 bg-slate-950/60 px-2.5 py-1.5";

function ChipSection(p: { title: string; items: string[] }) {
  if (p.items.length === 0) return null;
  return (
    <section aria-label={p.title}>
      <h4 className={H4}>{p.title}</h4>
      <ul className="mt-1 flex flex-wrap gap-1.5 text-xs text-slate-200">
        {p.items.map((item, i) => (
          <li
            key={`${item}-${i}`}
            className="rounded bg-slate-800/80 px-2 py-0.5"
          >
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function NamedSection(p: { title: string; items: Npc["talents"] }) {
  if (p.items.length === 0) return null;
  return (
    <section aria-label={p.title}>
      <h4 className={H4}>{p.title}</h4>
      <ul className="mt-1 space-y-1 text-xs text-slate-300">
        {p.items.map((item, i) => (
          <li key={`${item.name}-${i}`}>
            <span className="font-semibold text-slate-100">{item.name}:</span>{" "}
            {item.description}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function NpcStatDetails({ npc }: NpcStatDetailsProps) {
  const skills = npc.skills.map((s) =>
    s.rank !== undefined ? `${s.name} ${s.rank}` : s.name,
  );
  return (
    <div className="space-y-3 text-sm text-slate-200">
      <dl
        aria-label="Characteristics"
        className="grid grid-cols-3 gap-2 sm:grid-cols-6"
      >
        {STATS.map(([key, label]) => (
          <div key={key} className={STAT_BOX}>
            <dt className={DT_CLS}>{label}</dt>
            <dd className={DD_CLS}>{npc.characteristics[key]}</dd>
          </div>
        ))}
      </dl>
      <ChipSection title="Skills" items={skills} />
      <NamedSection title="Talents" items={npc.talents} />
      <NamedSection title="Abilities" items={npc.abilities} />
      {npc.weapons.length > 0 && (
        <section aria-label="Weapons">
          <h4 className={H4}>Weapons</h4>
          <ul className="mt-1 space-y-1.5 text-xs text-slate-300">
            {npc.weapons.map((w, i) => (
              <li key={`${w.name}-${i}`} className={WPN_CLS}>
                <span className="font-semibold text-slate-100">{w.name}</span>
                {` · ${w.skill} · Dmg ${w.damage}`}
                {w.critical !== undefined && ` · Crit ${w.critical}`}
                {` · ${w.range}`}
                {w.qualities.length > 0 && (
                  <span className="text-slate-400">
                    {` (${w.qualities.join(", ")})`}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
