import type { Npc } from "@dm-display/shared";

export type NpcStatDetailsProps = { npc: Npc };

const STAT_KEYS = [
  "brawn",
  "agility",
  "intellect",
  "cunning",
  "willpower",
  "presence",
] as const;

const H4 = "text-xs font-semibold uppercase tracking-wide text-slate-400";
const BOX =
  "rounded-md border border-slate-800 bg-slate-950/70 px-2 py-1.5 text-center";
const DT = "text-[11px] font-medium uppercase tracking-wide text-slate-400";
const CHIP = "rounded bg-slate-800/80 px-2 py-0.5";
const WPN = "rounded border border-slate-800 bg-slate-950/60 px-2.5 py-1.5";

function ChipSection(p: { title: string; items: string[] }) {
  if (p.items.length === 0) return null;
  return (
    <section aria-label={p.title}>
      <h4 className={H4}>{p.title}</h4>
      <ul className="mt-1 flex flex-wrap gap-1.5 text-xs text-slate-200">
        {p.items.map((item, i) => (
          <li key={`${item}-${i}`} className={CHIP}>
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
        {STAT_KEYS.map((key) => (
          <div key={key} className={BOX}>
            <dt className={DT}>{key.charAt(0).toUpperCase() + key.slice(1)}</dt>
            <dd className="text-base font-semibold text-slate-100">
              {npc.characteristics[key]}
            </dd>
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
              <li key={`${w.name}-${i}`} className={WPN}>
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
      <ChipSection title="Equipment" items={npc.equipment} />
      {npc.notes && (
        <section
          aria-label="DM Notes"
          className="rounded-md border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-xs text-amber-100"
        >
          <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-300">
            DM Notes
          </h4>
          <p className="mt-1 whitespace-pre-line">{npc.notes}</p>
        </section>
      )}
    </div>
  );
}
