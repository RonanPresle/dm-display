/** The NPC's weapons, one card each, with their qualities and ratings. */
import { rangeSchema } from "@dm-display/shared";
import { X } from "lucide-react";
import { useCatalog } from "../i18n/useCatalog";
import { entryOptions, offeredOptions } from "../utils/entryOptions";
import type { NpcDraft, QualityRow, WeaponRow } from "../utils/npcDraft";
import type { RuleLookup } from "../utils/ruleLookup";
import { editedRows, newKey } from "../utils/rows";
import { NpcSection } from "./NpcFields";
import { NpcNamePair } from "./NpcNamePair";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Select, type SelectOption } from "./ui/Select";

/** The Skill a new weapon starts on. */
const DEFAULT_SKILL = "melee-light";

type QualitiesProps = {
  qualities: QualityRow[];
  options: SelectOption[];
  change: (qualities: QualityRow[]) => void;
};

/** A weapon's qualities, each with its rating. */
function Qualities(p: QualitiesProps) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  const { qualities } = p;
  const add = () =>
    p.change([...qualities, { key: newKey(qualities), id: "", rating: "" }]);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className="text-xs text-text/70">{t.qualities}</span>
      {qualities.map((row) => {
        const set = (part: Partial<QualityRow> | null) =>
          p.change(editedRows(qualities, row.key, part));
        const known = p.options.find((o) => o.value === row.id);
        const removeLabel = t.remove(known?.label ?? (row.id || t.quality));
        return (
          <div key={row.key} className="flex items-center gap-1">
            <Select
              hideLabel
              label={t.quality}
              value={row.id}
              options={offeredOptions(p.options, row.id, t.none)}
              onChange={(id) => set({ id })}
            />
            <Input
              hideLabel
              type="number"
              min={0}
              max={10}
              label={t.rating}
              placeholder={t.none}
              className="w-14"
              value={row.rating}
              onChange={(rating) => set({ rating })}
            />
            <Button
              variant="icon"
              icon={X}
              aria-label={removeLabel}
              title={removeLabel}
              onClick={() => set(null)}
            />
          </div>
        );
      })}
      <Button variant="secondary" onClick={add}>
        {t.addQuality}
      </Button>
    </div>
  );
}

type WeaponCardProps = {
  row: WeaponRow;
  skills: SelectOption[];
  qualities: SelectOption[];
  change: (part: Partial<WeaponRow> | null) => void;
};

function WeaponCard(p: WeaponCardProps) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  const { row, change } = p;
  return (
    <div className="flex flex-col gap-1.5 rounded-md border border-divider px-2.5 py-2">
      <NpcNamePair
        labels={[t.rowNameFr, t.rowNameEn]}
        values={[row.nameFr, row.nameEn]}
        change={(lang, value) =>
          change(lang === "fr" ? { nameFr: value } : { nameEn: value })
        }
        what={row.nameFr || tx.npcSheet.weapons}
        remove={() => change(null)}
      />
      <div className="grid grid-cols-[minmax(0,1.6fr)_72px_72px_minmax(0,1fr)] items-end gap-1.5">
        <Select
          label={t.skill}
          value={row.skill}
          options={offeredOptions(p.skills, row.skill, t.none)}
          onChange={(skill) => change({ skill })}
        />
        <Input
          type="number"
          min={0}
          label={t.damage}
          value={row.damage}
          onChange={(damage) => change({ damage })}
        />
        <Input
          type="number"
          min={1}
          max={6}
          label={t.critical}
          value={row.critical}
          onChange={(critical) => change({ critical })}
        />
        <Select
          label={t.range}
          value={row.range}
          options={rangeSchema.options.map((value) => ({
            value,
            label: tx.ranges[value],
          }))}
          onChange={(value) => {
            const range = rangeSchema.safeParse(value).data;
            if (range) change({ range });
          }}
        />
      </div>
      <Qualities
        qualities={row.qualities}
        options={p.qualities}
        change={(qualities) => change({ qualities })}
      />
    </div>
  );
}

type WeaponsProps = {
  draft: NpcDraft;
  change: (part: Partial<NpcDraft>) => void;
  ruleLookup: RuleLookup;
};

export function Weapons(p: WeaponsProps) {
  const { tx, language } = useCatalog();
  const t = tx.npcEditor;
  const { weapons } = p.draft;
  const { sources } = p.ruleLookup;
  const skills = entryOptions(sources.skills, language);
  const qualities = entryOptions(sources.qualities, language);
  const add = () =>
    p.change({
      weapons: [
        ...weapons,
        {
          key: newKey(weapons),
          nameFr: "",
          nameEn: "",
          skill: DEFAULT_SKILL,
          damage: "",
          critical: "",
          range: "engaged",
          qualities: [],
        },
      ],
    });
  return (
    <NpcSection
      title={tx.npcSheet.weapons}
      action={
        <Button variant="secondary" onClick={add}>
          {t.addWeapon}
        </Button>
      }
    >
      {weapons.map((row) => (
        <WeaponCard
          key={row.key}
          row={row}
          skills={skills}
          qualities={qualities}
          change={(part) =>
            p.change({ weapons: editedRows(weapons, row.key, part) })
          }
        />
      ))}
    </NpcSection>
  );
}
