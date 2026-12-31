/** The NPC's abilities, equipment and GM notes. */
import { useCatalog } from "../i18n/useCatalog";
import type { Bilingual, NpcDraft } from "../utils/npcDraft";
import type { PickerReference } from "../utils/referencePicker";
import { editedRows, newKey } from "../utils/rows";
import { MarkdownField } from "./MarkdownField";
import { NpcSection } from "./NpcFields";
import { NpcNamePair } from "./NpcNamePair";
import { Button } from "./ui/Button";

type ExtraProps = {
  draft: NpcDraft;
  change: (part: Partial<NpcDraft>) => void;
};

export type References = { fr: PickerReference[]; en: PickerReference[] };

type BilingualProps = {
  labels: [string, string];
  value: Bilingual;
  change: (value: Bilingual) => void;
  references: References;
};

/** A rich text in both Languages, side by side when there is room. */
export function BilingualText(p: BilingualProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-2.5">
      {(["fr", "en"] as const).map((lang, i) => (
        <MarkdownField
          key={lang}
          profile="inline"
          label={p.labels[i] ?? ""}
          lang={lang}
          value={p.value[lang]}
          onChange={(text) => p.change({ ...p.value, [lang]: text })}
          references={p.references[lang]}
        />
      ))}
    </div>
  );
}

export function Abilities(p: ExtraProps & { references: References }) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  const { abilities } = p.draft;
  const add = () => {
    const blank = { name: { fr: "", en: "" }, text: { fr: "", en: "" } };
    p.change({
      abilities: [...abilities, { key: newKey(abilities), ...blank }],
    });
  };
  return (
    <NpcSection
      title={tx.npcSheet.abilities}
      action={
        <Button variant="secondary" onClick={add}>
          {t.addAbility}
        </Button>
      }
    >
      {abilities.map((row) => {
        const set = (part: Partial<typeof row> | null) =>
          p.change({ abilities: editedRows(abilities, row.key, part) });
        return (
          <div
            key={row.key}
            className="flex flex-col gap-1.5 rounded-md border border-divider px-2.5 py-2"
          >
            <NpcNamePair
              labels={[t.rowNameFr, t.rowNameEn]}
              value={row.name}
              change={(name) => set({ name })}
              what={row.name.fr || tx.npcSheet.abilities}
              remove={() => set(null)}
            />
            <BilingualText
              labels={[t.effectFr, t.effectEn]}
              value={row.text}
              change={(text) => set({ text })}
              references={p.references}
            />
          </div>
        );
      })}
    </NpcSection>
  );
}

export function Equipment(p: ExtraProps) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  const { equipment } = p.draft;
  const add = () =>
    p.change({
      equipment: [
        ...equipment,
        { key: newKey(equipment), name: { fr: "", en: "" } },
      ],
    });
  return (
    <NpcSection
      title={tx.npcSheet.equipment}
      action={
        <Button variant="secondary" onClick={add}>
          {t.addItem}
        </Button>
      }
    >
      {equipment.map((row) => {
        const set = (part: Partial<typeof row> | null) =>
          p.change({ equipment: editedRows(equipment, row.key, part) });
        return (
          <NpcNamePair
            key={row.key}
            labels={[t.itemFr, t.itemEn]}
            value={row.name}
            change={(name) => set({ name })}
            what={row.name.fr || tx.npcSheet.equipment}
            remove={() => set(null)}
          />
        );
      })}
    </NpcSection>
  );
}

export function Notes(p: ExtraProps & { references: References }) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  return (
    <NpcSection title={tx.npcSheet.gmNotes}>
      <BilingualText
        labels={[t.notesFr, t.notesEn]}
        value={p.draft.notes}
        change={(notes) => p.change({ notes })}
        references={p.references}
      />
    </NpcSection>
  );
}
