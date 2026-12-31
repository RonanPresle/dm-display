/** The NPC's Skills and talents, one row each, chosen by id. */
import { pickText, type FreeText } from "@dm-display/shared";
import { X } from "lucide-react";
import { useMemo } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type { Language } from "../utils/language";
import type { NpcDraft, SkillRow } from "../utils/npcDraft";
import { ruleReferences } from "../utils/pickerReferences";
import type { PickerReference } from "../utils/referencePicker";
import type { RuleLookup } from "../utils/ruleLookup";
import { MarkdownField } from "./MarkdownField";
import { NpcSection } from "./NpcFields";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Select, type SelectOption } from "./ui/Select";

type ListProps = {
  draft: NpcDraft;
  change: (part: Partial<NpcDraft>) => void;
  ruleLookup: RuleLookup;
};

type Named = { id: string; name: FreeText; isCustom?: boolean };

/** The merged Official and Custom entries by name, Custom ones starred. */
const options = (
  entries: readonly Named[],
  language: Language,
): SelectOption[] =>
  entries
    .map((e) => ({
      value: e.id,
      label: `${pickText(e.name, language).text}${e.isCustom ? " ★" : ""}`,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, language));

/** `list` with the row `key` changed, or gone with no `part`. */
const edited = <R extends SkillRow>(
  list: R[],
  key: number,
  part: Partial<R> | null,
): R[] =>
  part === null
    ? list.filter((row) => row.key !== key)
    : list.map((row) => (row.key === key ? { ...row, ...part } : row));

const newKey = (list: readonly SkillRow[]) =>
  Math.max(-1, ...list.map((row) => row.key)) + 1;

type RowProps = {
  label: string;
  maxRank: number;
  row: SkillRow;
  options: SelectOption[];
  change: (part: Partial<SkillRow> | null) => void;
};

/** An entry's id, its rank and its removal. */
function Row(p: RowProps) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  const { id } = p.row;
  // An id no list holds stays chosen, to be kept or replaced.
  const known = p.options.find((o) => o.value === id);
  const offered = [
    { value: "", label: t.none },
    ...(id && !known ? [{ value: id, label: id }] : []),
    ...p.options,
  ];
  const removeLabel = t.remove(known?.label ?? (id || p.label));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_64px_auto] items-end gap-1.5">
      <Select
        label={p.label}
        value={id}
        options={offered}
        onChange={(value) => p.change({ id: value })}
      />
      <Input
        type="number"
        min={0}
        max={p.maxRank}
        label={t.rank}
        value={p.row.rank}
        onChange={(rank) => p.change({ rank })}
      />
      <Button
        variant="icon"
        icon={X}
        aria-label={removeLabel}
        title={removeLabel}
        onClick={() => p.change(null)}
      />
    </div>
  );
}

function Skills({ draft, change, ruleLookup }: ListProps) {
  const { tx, language } = useCatalog();
  const t = tx.npcEditor;
  const { skills } = draft;
  const choices = options(ruleLookup.sources.skills, language);
  const add = () =>
    change({ skills: [...skills, { key: newKey(skills), id: "", rank: "" }] });
  return (
    <NpcSection
      title={t.skills}
      action={
        <Button variant="secondary" onClick={add}>
          {t.addSkill}
        </Button>
      }
    >
      {draft.type === "minion" && (
        <p className="text-xs text-neutral-700">{t.minionRank}</p>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-x-3.5 gap-y-1.5">
        {skills.map((row) => (
          <Row
            key={row.key}
            label={t.skill}
            maxRank={5}
            row={row}
            options={choices}
            change={(part) => change({ skills: edited(skills, row.key, part) })}
          />
        ))}
      </div>
    </NpcSection>
  );
}

type References = { fr: PickerReference[]; en: PickerReference[] };

function Talents(p: ListProps & { references: References }) {
  const { tx, language } = useCatalog();
  const t = tx.npcEditor;
  const { talents } = p.draft;
  const choices = options(p.ruleLookup.sources.talents, language);
  const add = () =>
    p.change({
      talents: [
        ...talents,
        { key: newKey(talents), id: "", rank: "", noteFr: "", noteEn: "" },
      ],
    });
  return (
    <NpcSection
      title={t.talents}
      action={
        <Button variant="secondary" onClick={add}>
          {t.addTalent}
        </Button>
      }
    >
      {talents.map((row) => {
        const set = (part: Partial<typeof row> | null) =>
          p.change({ talents: edited(talents, row.key, part) });
        return (
          <div
            key={row.key}
            className="flex flex-col gap-1.5 rounded-md border border-divider px-2.5 py-2"
          >
            <Row
              label={t.talent}
              maxRank={10}
              row={row}
              options={choices}
              change={set}
            />
            <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-2.5">
              <MarkdownField
                profile="inline"
                label={t.noteFr}
                lang="fr"
                value={row.noteFr}
                onChange={(noteFr) => set({ noteFr })}
                references={p.references.fr}
              />
              <MarkdownField
                profile="inline"
                label={t.noteEn}
                lang="en"
                value={row.noteEn}
                onChange={(noteEn) => set({ noteEn })}
                references={p.references.en}
              />
            </div>
            <span className="text-[11.5px] text-neutral-700">{t.noteHint}</span>
          </div>
        );
      })}
    </NpcSection>
  );
}

export function NpcListFields(p: ListProps) {
  const { tx } = useCatalog();
  const { sources } = p.ruleLookup;
  const references = useMemo(
    () => ({
      fr: ruleReferences(sources, "fr"),
      en: ruleReferences(sources, "en"),
    }),
    [sources],
  );
  return (
    <>
      <Skills {...p} />
      <Talents {...p} references={references} />
      <p className="text-xs leading-normal text-neutral-700">
        {tx.talentEditor.syntax}
      </p>
    </>
  );
}
